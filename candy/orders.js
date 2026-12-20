// Each string is a jar, bottom first. The last two jars are empty at the start.
export const orders = [
  ['双味小袋','ABBA','BAAB'],
  ['三色纸盒','ABCA','CABC','BCAB'],
  ['四色礼篮','ACDB','BCAD','DBCA','DABC']
];
export const complete = jars => jars.every(jar => !jar || jar === jar[0].repeat(4));

export function legal(jars, from, to) {
  const top = jars[from].at(-1);
  return from !== to && !!top && jars[to].length < 4 && (!jars[to] || jars[to].endsWith(top));
}

export function transfer(jars, from, to) {
  const result = jars.slice();
  result[to] += result[from].at(-1);
  result[from] = result[from].slice(0,-1);
  return result;
}

// Equivalent jar permutations are interchangeable. Keep the original indexes for the first move.
export function suggest(start) {
  const key = jars => jars.slice().sort().join('/');
  const seen = new Set([key(start)]);
  const queue = [{jars:start}];
  for (let i = 0; i < queue.length; i++) {
    const {jars, first} = queue[i];
    for (let from = 0; from < jars.length; from++) {
      if (!jars[from] || jars[from] === jars[from][0].repeat(4)) continue;
      for (let to = 0; to < jars.length; to++) {
        if (!legal(jars, from, to)) continue;
        const next = transfer(jars, from, to);
        const id = key(next);
        if (seen.has(id)) continue;
        const move = first || [from,to];
        if (complete(next)) return move;
        seen.add(id);
        queue.push({jars:next, first:move});
      }
    }
  }
  return null;
}
