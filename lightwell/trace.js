export function trace(grid, source = "S", direction = [1, 0], stops = "ST#") {
  const y0 = grid.findIndex(row => row.includes(source));
  let x = grid[y0].indexOf(source), y = y0, [dx, dy] = direction;
  const points = [[x+.5,y+.5]], lamps = new Set(), seen = new Set();
  for (;;) {
    const key = [x,y,dx,dy].join();
    if (seen.has(key)) return {points,lamps,end:"loop"};
    seen.add(key);
    x += dx; y += dy;
    if (x<0 || x>=grid.length || y<0 || y>=grid.length) {
      points.push([x+.5-dx/2,y+.5-dy/2]);
      return {points,lamps,end:"edge"};
    }
    points.push([x+.5,y+.5]);
    const tile = grid[y][x];
    if (tile === "*") lamps.add(y*grid.length+x);
    if (stops.includes(tile)) return {points,lamps,end:tile};
    if (tile === "s") [dx,dy] = [-dy,-dx];
    if (tile === "b") [dx,dy] = [dy,dx];
  }
}
