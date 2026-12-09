// Bilanz eines Fahrers am Rennende: Strecke, Höhenmeter, aktive Kilokalorien. Ohne Pulsmesser geschätzt aus der getretenen Arbeit:
// Wirkungsgrad des Körpers beim Radfahren rund 24 %, 1 kcal = 4,184 kJ, also etwa 1 kcal je kJ am Pedal.
export const kcalFromKj = kj => kj / 0.24 / 4.184;
export function summary(race, r) { return { km: Math.max(0, Math.min(r.s, race.total)) / 1000, up: r.stats.up || 0, kj: r.stats.kj || 0, kcal: kcalFromKj(r.stats.kj || 0) }; }
