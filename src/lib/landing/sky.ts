// Sun arc in a 180×84 viewBox: centre (90, 70), radius 62, sunrise on the left.
const CX = 90;
const CY = 70;
const R = 62;

export function sunPosition(minutes: number, sunrise: number, sunset: number) {
  const f = Math.min(1, Math.max(0, (minutes - sunrise) / (sunset - sunrise)));
  const angle = Math.PI * (1 - f);
  return { f, x: CX + R * Math.cos(angle), y: CY - R * Math.sin(angle) };
}

export function daylightText(minutes: number, sunrise: number, sunset: number) {
  if (minutes < sunrise) return `Sun rises at ${clock(sunrise)}`;
  const left = sunset - minutes;
  if (left <= 0) return "Sun has set";
  return `${Math.floor(left / 60)} h ${left % 60} min of daylight left`;
}

export function clock(minutes: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

/** `count` items starting at `start`, wrapping around. */
export function rotate<T>(items: readonly T[], start: number, count: number): T[] {
  if (items.length === 0) return [];
  const from = start % items.length;
  return [...items.slice(from), ...items.slice(0, from)].slice(0, count);
}
