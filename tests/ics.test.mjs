// The calendar file (HSH-71): checks it follows the iCalendar rules that Apple, Outlook and Google read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeIcs } from "../app/ics.js";

const now = new Date(Date.UTC(2026, 11, 12, 2, 0, 0));
test("an all-day date: whole day, a reminder the day before, special characters escaped", () => {
  const ics = makeIcs([{ title: "Taxes, 1er versement; Montréal", date: new Date(2027, 2, 2), description: "ligne 1\nligne 2" }], now);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.match(ics, /DTSTART;VALUE=DATE:20270302\r\nDTEND;VALUE=DATE:20270303/);
  assert.ok(ics.includes("SUMMARY:Taxes\\, 1er versement\\; Montréal"));
  assert.match(ics, /DESCRIPTION:ligne 1\\nligne 2/);
  assert.match(ics, /TRIGGER:-PT15H/);
  assert.doesNotMatch(ics, /VTIMEZONE/, "no time zone needed for all-day dates");
  assert.match(ics, /DTSTAMP:20261212T020000Z/);
});
test("a timed appointment: Quebec time zone, with its rules, and the right end time", () => {
  const ics = makeIcs([{ title: "Inspection préachat", date: new Date(2027, 3, 10), time: "18:30", minutes: 90 }], now);
  assert.match(ics, /BEGIN:VTIMEZONE\r\nTZID:America\/Toronto/);
  assert.match(ics, /DTSTART;TZID=America\/Toronto:20270410T183000\r\nDTEND;TZID=America\/Toronto:20270410T200000/);
});
test("long lines are folded at 75 bytes without breaking accented letters", () => {
  const ics = makeIcs([{ title: "é".repeat(80), date: new Date(2027, 0, 1) }], now);
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.match(ics.replace(/\r\n /g, ""), new RegExp("SUMMARY:" + "é".repeat(80)));
});
test("the same date twice gets the same id, so adding it again updates it instead of duplicating", () => {
  const a = makeIcs([{ title: "X", date: new Date(2027, 0, 1) }], now).match(/UID:(.+)/)[1];
  const b = makeIcs([{ title: "X", date: new Date(2027, 0, 1) }], now).match(/UID:(.+)/)[1];
  assert.equal(a, b);
});
