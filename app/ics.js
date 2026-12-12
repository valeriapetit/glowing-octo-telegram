// "Add to calendar" (HSH-71): a standard .ics file, made in the browser.
// Apple Calendar, Outlook and Google Calendar all read it. No account to link, nothing sent anywhere.

export const TZ = "America/Toronto"; // Quebec's clock (same as Montreal)
// The time-zone rules, so Outlook places timed events right (DST: 2nd Sunday of March to 1st Sunday of November).
const VTZ = ["BEGIN:VTIMEZONE", "TZID:America/Toronto",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
  "END:VTIMEZONE"];

const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const stamp = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
// Text values: escape \ ; , and line breaks.
const esc = s => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Lines longer than 75 bytes are folded (a line break, then a space), without cutting a character in two.
function fold(line) {
  const out = []; let cur = "", n = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}
function uid(e) { // the same date and title always gives the same id, so adding twice updates instead of duplicating
  let h = 0; for (const ch of `${e.title}|${ymd(e.date)}|${e.time || ""}`) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return `${h.toString(36)}-${ymd(e.date)}@home-sweet-home`;
}

// e: { title, date (a Date, local day), time ("19:00" or empty), minutes (length if timed), description, location }
function vevent(e, now) {
  const lines = ["BEGIN:VEVENT", `UID:${uid(e)}`, `DTSTAMP:${stamp(now)}`];
  if (e.time && /^\d{2}:\d{2}$/.test(e.time)) {
    const [h, m] = e.time.split(":").map(Number);
    const end = new Date(e.date.getFullYear(), e.date.getMonth(), e.date.getDate(), h, m + (e.minutes || 60));
    lines.push(`DTSTART;TZID=${TZ}:${ymd(e.date)}T${pad(h)}${pad(m)}00`, `DTEND;TZID=${TZ}:${ymd(end)}T${pad(end.getHours())}${pad(end.getMinutes())}00`);
  } else {
    const next = new Date(e.date.getFullYear(), e.date.getMonth(), e.date.getDate() + 1);
    lines.push(`DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(next)}`, "TRANSP:TRANSPARENT");
  }
  lines.push(`SUMMARY:${esc(e.title)}`);
  if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
  if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
  // one gentle reminder: the day before (timed events: at that time the day before; all-day: 9 a.m. the day before)
  lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${e.time ? "-P1D" : "-PT15H"}`, "END:VALARM", "END:VEVENT");
  return lines;
}

export function makeIcs(events, now = new Date()) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Home Sweet Home//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...(events.some(e => e.time) ? VTZ : []), ...events.flatMap(e => vevent(e, now)), "END:VCALENDAR"];
  return lines.map(fold).join("\r\n") + "\r\n";
}

// Hand the file to the phone: iPhone offers "Add to Calendar"; Android and computers open it with the calendar app.
export function downloadIcs(events, name) {
  const url = URL.createObjectURL(new Blob([makeIcs(events)], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
