// Direction helpers shared by actors and the world.
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
export const canGo = (world, x, y, dir) => !world.isWall(x + DIRS[dir][0], y + DIRS[dir][1]);
