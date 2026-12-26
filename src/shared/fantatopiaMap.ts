// Auto-extracted from the official Fantatopia world map (https://mud.kangatnewyork.com/world/)
// Canonical 60 x 50 grid (908 land tiles, 54 reef/whirlpool cells).
// Scaled 6x larger than v0.4: 360 world units per cell => 21,600 x 18,000 ocean.

export const MAP_COLS = 60;
export const MAP_ROWS = 50;
export const MAP_CELL_SIZE = 360;
export const MAP_WORLD_WIDTH = MAP_COLS * MAP_CELL_SIZE; // 21600
export const MAP_WORLD_HEIGHT = MAP_ROWS * MAP_CELL_SIZE; // 18000
export const MAP_HALF_X = MAP_WORLD_WIDTH / 2; // 10800
export const MAP_HALF_Z = MAP_WORLD_HEIGHT / 2; // 9000

export const FANTATOPIA_LAND_GRID: readonly string[] = [
  '.......................#########...............####..#######',
  '..........................####................#####..#######',
  '..............................................###....#######',
  '.#....####...................................##......#######',
  '.....######..................................#......########',
  '....########........................................########',
  '...###....###.....................................##########',
  '..####.........................................#############',
  '..###........................................###############',
  '..##........................................################',
  '..##.......................................#################',
  '..##..#......................#.............#################',
  '...##.....................................##################',
  '.#.###......#............................###################',
  '....##....###............................###################',
  '.##....#####.............................###################',
  '..##..#####..............................###################',
  '.....#####...............................###################',
  '......###................................###################',
  '.......................#...#.............###################',
  '..........................##.#...........###################',
  '....................#....###.##..........###################',
  '........................####.###.........####..#############',
  '........................##...............##....#############',
  '.......................###.#.###..............##############',
  '.........................#...###.............###############',
  '..........................##.##.............################',
  '.......................#.###.##.............################',
  '.........................###.##...........#...##############',
  '..........................#..#............#...##############',
  '..........................................#...##############',
  '........................#.....................##############',
  '......................#.....................#..#############',
  '........##..................................#..#############',
  '.......####.................................##.#############',
  '......#####.................................##.#############',
  '.....######..................................#.#############',
  '.....#####.....................................####.########',
  '....######......................................##..########',
  '....#####...#...................................##...#######',
  '...######..##.................................#.##.....#####',
  '..######...##...................................##.....#####',
  '..######..###...................................##..#..#####',
  '..######...##.........................#..........#..########',
  '..######...#........................................########',
  '...####.............................................########',
  '....##........................................#....#########',
  '....#.........................................###..#########',
  '..............................................##############',
  '..............................................##############',
];

export const FANTATOPIA_REEF_CELLS: readonly (readonly [number, number])[] = [
  [0, 11],
  [1, 11],
  [1, 12],
  [2, 12],
  [2, 13],
  [11, 45],
  [12, 44],
  [12, 45],
  [19, 20],
  [19, 21],
  [19, 22],
  [19, 0],
  [20, 0],
  [20, 22],
  [20, 31],
  [20, 32],
  [21, 0],
  [21, 30],
  [21, 31],
  [21, 32],
  [21, 33],
  [21, 34],
  [22, 0],
  [22, 1],
  [22, 31],
  [22, 33],
  [22, 34],
  [23, 31],
  [23, 32],
  [23, 33],
  [23, 34],
  [24, 32],
  [24, 33],
  [25, 32],
  [25, 33],
  [29, 2],
  [30, 1],
  [30, 2],
  [30, 49],
  [31, 1],
  [31, 48],
  [31, 49],
  [32, 0],
  [32, 1],
  [31, 47],
  [32, 47],
  [32, 48],
  [33, 47],
  [34, 47],
  [35, 47],
  [36, 47],
  [36, 48],
  [37, 48],
  [38, 48],
];

export function gridToWorldX(col: number): number {
  return (col + 0.5) * MAP_CELL_SIZE - MAP_HALF_X;
}

export function gridToWorldZ(row: number): number {
  return (row + 0.5) * MAP_CELL_SIZE - MAP_HALF_Z;
}

export function worldToGridCol(x: number): number {
  return Math.floor((x + MAP_HALF_X) / MAP_CELL_SIZE);
}

export function worldToGridRow(z: number): number {
  return Math.floor((z + MAP_HALF_Z) / MAP_CELL_SIZE);
}

export function isLandCell(col: number, row: number): boolean {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
  return FANTATOPIA_LAND_GRID[row].charCodeAt(col) === 35; // '#'
}

export function isLandWorld(x: number, z: number): boolean {
  return isLandCell(worldToGridCol(x), worldToGridRow(z));
}

export function isCoastalLandCell(col: number, row: number): boolean {
  if (!isLandCell(col, row)) return false;
  return (
    !isLandCell(col - 1, row) ||
    !isLandCell(col + 1, row) ||
    !isLandCell(col, row - 1) ||
    !isLandCell(col, row + 1)
  );
}

/**
 * Coastline collision radius (world units) from hard land cell edges.
 * Accounts for the 2-pass Gaussian smoothed 3D beach slope (~45–60u beyond cell edge)
 * plus ship hull clearance while leaving >115u of clear water around every port center.
 */
export const COAST_COLLISION_RADIUS = 64;

/**
 * Smooth circle-vs-grid-cell push-out so ships glide along Fantatopia coastlines
 * without clipping into continents, islands, or smoothed sandy beach slopes.
 */
export function resolveLandCollision(
  x: number,
  z: number,
  radius: number = COAST_COLLISION_RADIUS
): { x: number; z: number; collided: boolean } {
  let nx = x;
  let nz = z;
  let collided = false;

  const minC = Math.max(0, worldToGridCol(nx - radius) - 1);
  const maxC = Math.min(MAP_COLS - 1, worldToGridCol(nx + radius) + 1);
  const minR = Math.max(0, worldToGridRow(nz - radius) - 1);
  const maxR = Math.min(MAP_ROWS - 1, worldToGridRow(nz + radius) + 1);

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (!isLandCell(c, r)) continue;
      const cellMinX = c * MAP_CELL_SIZE - MAP_HALF_X;
      const cellMaxX = cellMinX + MAP_CELL_SIZE;
      const cellMinZ = r * MAP_CELL_SIZE - MAP_HALF_Z;
      const cellMaxZ = cellMinZ + MAP_CELL_SIZE;

      const closestX = Math.max(cellMinX, Math.min(nx, cellMaxX));
      const closestZ = Math.max(cellMinZ, Math.min(nz, cellMaxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Center is inside land cell: push out along shallowest edge
          const penLeft = nx - cellMinX;
          const penRight = cellMaxX - nx;
          const penTop = nz - cellMinZ;
          const penBottom = cellMaxZ - nz;
          const m = Math.min(penLeft, penRight, penTop, penBottom);
          if (m === penLeft) nx = cellMinX - radius;
          else if (m === penRight) nx = cellMaxX + radius;
          else if (m === penTop) nz = cellMinZ - radius;
          else nz = cellMaxZ + radius;
        }
      }
    }
  }
  return { x: nx, z: nz, collided };
}
