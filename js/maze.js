// Maze as data: ASCII rows. # wall, . pip, P player start, G ghost start, space empty.
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function parseMaze(level) {
  const rows = level.rows;
  const maze = { w: rows[0].length, h: rows.length, walls: [], pips: new Set(), player: null, ghosts: [] };
  rows.forEach((row, y) => {
    maze.walls[y] = [];
    [...row].forEach((c, x) => {
      maze.walls[y][x] = c === '#';
      if (c === '.') maze.pips.add(x + ',' + y);
      if (c === 'P') maze.player = { x, y };
      if (c === 'G') maze.ghosts.push({ x, y });
    });
  });
  return maze;
}

export const isWall = (maze, x, y) => y < 0 || x < 0 || y >= maze.h || x >= maze.w || maze.walls[y][x];
export const canGo = (maze, x, y, dir) => !isWall(maze, x + DIRS[dir][0], y + DIRS[dir][1]);
