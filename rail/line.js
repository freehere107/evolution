export const offsets = [-6, 1, 6, -1];

export function adjacent(a, b) {
  return Math.abs(a % 6 - b % 6) + Math.abs(Math.floor(a / 6) - Math.floor(b / 6)) === 1;
}

export function build(trip) {
  const track = Array(30).fill(null);
  trip.path.forEach((cell, i, path) => {
    const entry = i === 0 ? 3 : offsets.indexOf(path[i - 1] - cell);
    const openEnd = trip.planning && cell % 6 !== 5 ? (entry + 2) % 4 : 1;
    const exit = i === path.length - 1 ? openEnd : offsets.indexOf(path[i + 1] - cell);
    const twist = trip.twists.includes(cell) ? cell % 3 + 1 : 0;
    const straight = (exit + 2) % 4 === entry;
    const spin = straight && twist ? 1 : twist;
    track[cell] = { ports: [(entry + spin) % 4, (exit + spin) % 4], home: [entry, exit] };
  });
  return track;
}

const encodeCells = cells => cells.map(n => n.toString(36)).join('');
const decodeCells = text => Array.from(text, c => parseInt(c, 36));

export function invitation(path, stations, name) {
  const url = new URL('./', location.href);
  url.hash = ['line1', encodeCells(path), encodeCells(stations), encodeURIComponent(name)].join('/');
  return url.href;
}

export function readLine(hash) {
  const match = /^#line1\/([0-9a-t]{6,30})\/([0-9a-t]{1,5})\/([^/]{1,144})$/.exec(hash);
  if (!match) return null;
  const path = decodeCells(match[1]);
  const stations = decodeCells(match[2]);
  if (path[0] % 6 !== 0 || path.at(-1) % 6 !== 5 || new Set(path).size !== path.length ||
      path.slice(1).some((cell, i) => !adjacent(path[i], cell)) ||
      new Set(stations).size !== stations.length || stations.some(n => !path.slice(1, -1).includes(n))) return null;
  let name;
  try { name = decodeURIComponent(match[3]).trim(); } catch { return null; }
  if (!name || name.length > 12 || /[\u0000-\u001f\u007f-\u009f]/.test(name)) return null;
  // Scramble alternate segments, including the first interior cell on every line.
  const twists = path.slice(1, -1).filter((_, i) => i % 2 === 0);
  return { name, path, stations, twists };
}
