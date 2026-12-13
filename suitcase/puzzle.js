export const itemTypes = [
  ["卷毯", "#e89569"], ["水壶", "#8bb9b1"], ["外套", "#e1b95b"], ["书袋", "#92a583"],
  ["围巾", "#af94a4"], ["相机", "#83a7c3"], ["茶盒", "#cc9184"], ["手套", "#b3ad71"]
];

const trips = [
  { name: "海盐", code: "HYN", subtitle: "去海边过周末", layout: ["AAAB", "DCBB", "DCCB"], turns: [1, 3, 2, 1] },
  { name: "松林", code: "SNL", subtitle: "搭慢车进森林", layout: ["AABBC", "ADBBC", "ADCCC", "DDEEE"], turns: [1, 0, 2, 3, 1] },
  { name: "雪岭", code: "XLG", subtitle: "去雪线看日出", layout: ["AABBBC", "ADDEBC", "FDDECC", "FFGEEH", "FGGGHH"], turns: [1, 3, 1, 0, 1, 1, 2, 2] }
];

function normalize(cells) {
  const left = Math.min(...cells.map(([x]) => x));
  const top = Math.min(...cells.map(([, y]) => y));
  return cells.map(([x, y]) => [x - left, y - top]).sort(([x, y], [u, v]) => y - v || x - u);
}

function rotate(cells) {
  return normalize(cells.map(([x, y]) => [-y, x]));
}

export function makeRoute(trip) {
  const {layout} = trip;
  const pieces = trip.turns.map((start, id) => {
    const cells = [];
    layout.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter.charCodeAt(0) === 65 + id) cells.push([x, y]);
    }));
    const forms = [normalize(cells)];
    for (let i = 1; i < 4; i++) forms.push(rotate(forms[i - 1]));
    const [name, color] = itemTypes[id];
    return { id, name, color, start, forms, home: { x: cells[0][0], y: cells[0][1], turn: 0 } };
  });
  return { name: trip.name, code: trip.code, subtitle: trip.subtitle, width: layout[0].length, height: layout.length, pieces };
}

export const routes = trips.map(makeRoute);

// An item's first occupied square is the registration mark shown on its card.
export function absoluteCells(piece, { x, y, turn }) {
  const form = piece.forms[turn];
  const [ax, ay] = form[0];
  return form.map(([dx, dy]) => [x + dx - ax, y + dy - ay]);
}

export function boardCells(route, packed) {
  const board = Array(route.width * route.height).fill(null);
  packed.forEach((at, id) => {
    if (at) absoluteCells(route.pieces[id], at).forEach(([x, y]) => { board[y * route.width + x] = id; });
  });
  return board;
}

export function fits(route, board, piece, at) {
  return absoluteCells(piece, at).every(([x, y]) => x >= 0 && y >= 0 && x < route.width && y < route.height && board[y * route.width + x] === null);
}

export function restore(route, saved) {
  const packed = route.pieces.map(() => null);
  if (!Array.isArray(saved) || saved.length !== packed.length) return packed;
  for (const [id, at] of saved.entries()) {
    if (at === null) continue;
    if (!at || !Number.isInteger(at.x) || !Number.isInteger(at.y) || !Number.isInteger(at.turn) || at.turn < 0 || at.turn > 3 ||
      !fits(route, boardCells(route, packed), route.pieces[id], at)) return route.pieces.map(() => null);
    packed[id] = { x: at.x, y: at.y, turn: at.turn };
  }
  return packed;
}

// Search the piece with the fewest legal placements first. Boards have at most 30 squares.
export function completion(route, packed) {
  const options = route.pieces.map((piece, id) => {
    if (packed[id]) return [];
    const found = new Set();
    const positions = [];
    for (let turn = 0; turn < 4; turn++) {
      const key = JSON.stringify(piece.forms[turn]);
      if (found.has(key)) continue;
      found.add(key);
      for (let y = 0; y < route.height; y++) for (let x = 0; x < route.width; x++) {
        const at = { x, y, turn };
        const cells = absoluteCells(piece, at);
        if (cells.some(([cx, cy]) => cx < 0 || cy < 0 || cx >= route.width || cy >= route.height)) continue;
        const mask = cells.reduce((bits, [cx, cy]) => bits | (1 << (cy * route.width + cx)), 0);
        positions.push({ mask, at });
      }
    }
    return positions;
  });
  const answer = packed.slice();
  const taken = boardCells(route, packed).reduce((mask, id, index) => id === null ? mask : mask | (1 << index), 0);
  function search(mask) {
    let next = -1, best = null;
    for (let id = 0; id < answer.length; id++) {
      if (answer[id]) continue;
      const possible = options[id].filter(option => !(option.mask & mask));
      if (!possible.length) return false;
      if (!best || possible.length < best.length) { next = id; best = possible; }
    }
    if (next < 0) return true;
    for (const option of best) {
      answer[next] = option.at;
      if (search(mask | option.mask)) return true;
    }
    answer[next] = null;
    return false;
  }
  return search(taken) ? answer : null;
}
