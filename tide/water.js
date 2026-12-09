export const tide = [0, 1, 2, 1];
export const start = 10;
export const goal = 14;

export function canLand(from, to, height, turn) {
  const distance = Math.abs(from % 5 - to % 5) +
    Math.abs(Math.floor(from / 5) - Math.floor(to / 5));
  return distance <= 1 && height > tide[(turn + 1) % tide.length];
}

// Reaching the same stone at the same tide phase later cannot improve a route.
export function shortestCrossing(heights) {
  const frontier = [{ position: start, turn: 0 }];
  const visited = new Set([start]);
  for (const { position, turn } of frontier) {
    for (let next = 0; next < heights.length; next++) {
      if (!canLand(position, next, Number(heights[next]), turn)) continue;
      if (next === goal) return turn + 1;
      const state = ((turn + 1) % tide.length) * heights.length + next;
      if (visited.has(state)) continue;
      visited.add(state);
      frontier.push({ position: next, turn: turn + 1 });
    }
  }
  return null;
}

export function readMap() {
  const map = new URLSearchParams(location.search).get("map");
  if (!map || !/^[0-3]{25}$/.test(map) || map[start] !== "3" || map[goal] !== "3") return null;
  return map;
}
