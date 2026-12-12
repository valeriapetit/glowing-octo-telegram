// Your team (HSH-69): the pros you meet along the way, as the party in your inventory.
// One simple character per role, in the same line-art hand as Clé and the item icons.
// Kept short on purpose: a name, a role, and a way to reach them. No notes, so no private details.

const P = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
const HEAD = `<circle cx="13" cy="10" r="4.5"/>`, BODY = `<path d="M4 29c0-5.5 4-9 9-9s9 3.5 9 9"/>`;
// Each character: a person on the left, the tool of their trade on the right.
const CHAR = {
  realtor: `${HEAD}${BODY}<path d="M26.5 12v17"/><rect x="21.5" y="12" width="9" height="6.5" rx="1"/><path d="M24 16.6l2.5-2.2 2.5 2.2"/>`,
  mortgage: `${HEAD}${BODY}<path d="M11 21.3l2 1.4 2-1.4"/><circle cx="26" cy="23" r="4"/><path d="M26 21v4"/>`,
  banker: `${HEAD}${BODY}<path d="M21 17.5h10M22.5 17.5v6M26 17.5v6M29.5 17.5v6M21 24h10M21 17.5l5-3.5 5 3.5"/>`,
  inspector: `${HEAD}${BODY}<circle cx="25" cy="14" r="3.6"/><path d="M27.6 16.6l3 3"/>`,
  notary: `<circle cx="13" cy="10" r="4.5"/><circle cx="11.2" cy="10" r="1.4"/><circle cx="14.8" cy="10" r="1.4"/>${BODY}<path d="M23 28c2.5-5.5 5-9.5 8-13c-.6 4.4-2.6 8.6-5.6 11.2M23 28l1.2-2.4"/>`,
  insurer: `${HEAD}${BODY}<path d="M20.5 16a5.5 5.5 0 0 1 11 0z"/><path d="M26 16v7a1.5 1.5 0 0 1-3 0"/>`,
  manager: `${HEAD}${BODY}<rect x="21" y="13.5" width="8.5" height="11" rx="1.5"/><path d="M23.3 13.5v-1.3h3.9v1.3M23.5 17.5h3.5M23.5 20.5h3.5"/>`,
  contractor: `<circle cx="13" cy="11" r="4.2"/><path d="M7.6 8.6a5.4 5.4 0 0 1 10.8 0zM6.5 8.6h13"/>${BODY}<path d="M24 28l4.5-8M27.2 18.2a2.4 2.4 0 1 0 3.4 2.6"/>`,
};
export const ROLES = Object.keys(CHAR);
export const character = (role, size = 44) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 34 32" ${P} aria-hidden="true">${CHAR[role] || CHAR.contractor}</svg>`;

// The quest step where you usually meet each pro: the step's card offers to add them, right then.
export const MEET_AT = { preapproval: "mortgage", visits: "realtor", inspection: "inspector", notary: "notary" };

// Slots: everyone you've added (in role order), then one open slot per role still missing.
export function slots(team) {
  const byRole = r => team.filter(a => a.role === r);
  return ROLES.flatMap(r => byRole(r).length ? byRole(r).map(a => ({ a, role: r })) : [{ role: r }]);
}
