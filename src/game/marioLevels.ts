export const TILE = 32;
export const VIEW_WIDTH = 832; // 26 tiles
export const VIEW_HEIGHT = 448; // 14 tiles
export const LEVEL_ROWS = 14;

export type GameScreenState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type BlockKind =
  | 'GROUND'
  | 'BRICK'
  | 'QUESTION_COIN'
  | 'QUESTION_MUSHROOM'
  | 'USED_BLOCK'
  | 'HARD_BLOCK'
  | 'PIPE_TOP_LEFT'
  | 'PIPE_TOP_RIGHT'
  | 'PIPE_BODY_LEFT'
  | 'PIPE_BODY_RIGHT';

export interface TileBlock {
  col: number;
  row: number;
  kind: BlockKind;
  bumpOffset: number;
  bumpVel: number;
}

export type EnemyKind = 'GOOMBA' | 'KOOPA';

export interface EnemySpawn {
  col: number;
  row: number;
  kind: EnemyKind;
  dir?: -1 | 1;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  alive: boolean;
  squashedTimer: number;
}

export interface CoinItem {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export interface MushroomItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  emergeRemaining: number;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingScore {
  x: number;
  y: number;
  text: string;
  life: number;
}

export interface LevelTheme {
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  hillHighlight: string;
  groundTop: string;
  groundFill: string;
  brickFill: string;
  brickMortar: string;
  isNight: boolean;
}

export interface LevelDefinition {
  id: string;
  name: string;
  cols: number;
  theme: LevelTheme;
  flagCol: number;
  castleCol: number;
  blocks: TileBlock[];
  coins: Array<{ col: number; row: number }>;
  enemies: EnemySpawn[];
}

const SUNNY_THEME: LevelTheme = {
  skyTop: '#4a85f6',
  skyBottom: '#78b0ff',
  hillColor: '#2ea043',
  hillHighlight: '#3fb950',
  groundTop: '#22c55e',
  groundFill: '#9a4a1a',
  brickFill: '#c84c0c',
  brickMortar: '#4a1b04',
  isNight: false,
};

const CAVERN_THEME: LevelTheme = {
  skyTop: '#0b1224',
  skyBottom: '#16233f',
  hillColor: '#1e293b',
  hillHighlight: '#334155',
  groundTop: '#38bdf8',
  groundFill: '#334155',
  brickFill: '#475569',
  brickMortar: '#0f172a',
  isNight: true,
};

const SKYBRIDGE_THEME: LevelTheme = {
  skyTop: '#2563eb',
  skyBottom: '#93c5fd',
  hillColor: '#15803d',
  hillHighlight: '#22c55e',
  groundTop: '#4ade80',
  groundFill: '#854d0e',
  brickFill: '#d97706',
  brickMortar: '#451a03',
  isNight: false,
};

const PIPE_VALLEY_THEME: LevelTheme = {
  skyTop: '#0f766e',
  skyBottom: '#5eead4',
  hillColor: '#115e59',
  hillHighlight: '#14b8a6',
  groundTop: '#10b981',
  groundFill: '#7c2d12',
  brickFill: '#b45309',
  brickMortar: '#451a03',
  isNight: false,
};

const CANYON_THEME: LevelTheme = {
  skyTop: '#7c2d12',
  skyBottom: '#fb923c',
  hillColor: '#451a03',
  hillHighlight: '#9a3412',
  groundTop: '#f59e0b',
  groundFill: '#572a1c',
  brickFill: '#b91c1c',
  brickMortar: '#450a0a',
  isNight: false,
};

const FORTRESS_THEME: LevelTheme = {
  skyTop: '#1a1236',
  skyBottom: '#311e5c',
  hillColor: '#2c1e4a',
  hillHighlight: '#432d73',
  groundTop: '#f59e0b',
  groundFill: '#572a1c',
  brickFill: '#9f2b2b',
  brickMortar: '#290a0a',
  isNight: true,
};

function makeBlock(col: number, row: number, kind: BlockKind): TileBlock {
  return { col, row, kind, bumpOffset: 0, bumpVel: 0 };
}

function addGroundSpan(blocks: TileBlock[], startCol: number, endCol: number): void {
  for (let c = startCol; c <= endCol; c++) {
    blocks.push(makeBlock(c, 12, 'GROUND'));
    blocks.push(makeBlock(c, 13, 'GROUND'));
  }
}

function addPipe(blocks: TileBlock[], leftCol: number, topRow: number): void {
  blocks.push(makeBlock(leftCol, topRow, 'PIPE_TOP_LEFT'));
  blocks.push(makeBlock(leftCol + 1, topRow, 'PIPE_TOP_RIGHT'));
  for (let r = topRow + 1; r <= 11; r++) {
    blocks.push(makeBlock(leftCol, r, 'PIPE_BODY_LEFT'));
    blocks.push(makeBlock(leftCol + 1, r, 'PIPE_BODY_RIGHT'));
  }
}

function addStairs(
  blocks: TileBlock[],
  startCol: number,
  height: number,
  ascending: boolean
): void {
  for (let i = 0; i < height; i++) {
    const col = startCol + i;
    const steps = ascending ? i + 1 : height - i;
    for (let s = 0; s < steps; s++) {
      blocks.push(makeBlock(col, 11 - s, 'HARD_BLOCK'));
    }
  }
}

function buildStage1(): LevelDefinition {
  const cols = 112;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 32);
  addGroundSpan(blocks, 35, 58);
  addGroundSpan(blocks, 61, cols - 1);

  blocks.push(makeBlock(11, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(14, 8, 'BRICK'));
  blocks.push(makeBlock(15, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(16, 8, 'BRICK'));
  blocks.push(makeBlock(17, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(16, 4, 'QUESTION_COIN'));

  coins.push({ col: 8, row: 10 }, { col: 9, row: 10 });

  addPipe(blocks, 22, 10);
  addPipe(blocks, 28, 9);
  addPipe(blocks, 41, 9);

  coins.push({ col: 33, row: 8 }, { col: 34, row: 8 });
  blocks.push(makeBlock(38, 8, 'QUESTION_COIN'));

  for (let c = 47; c <= 52; c++) {
    blocks.push(makeBlock(c, 8, c === 49 ? 'QUESTION_MUSHROOM' : 'BRICK'));
  }
  coins.push(
    { col: 48, row: 6 },
    { col: 49, row: 6 },
    { col: 50, row: 6 },
    { col: 51, row: 6 }
  );

  coins.push({ col: 59, row: 8 }, { col: 60, row: 8 });

  blocks.push(makeBlock(65, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(68, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(71, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(68, 4, 'QUESTION_MUSHROOM'));

  for (let c = 76; c <= 81; c++) {
    blocks.push(makeBlock(c, 8, c === 78 ? 'QUESTION_COIN' : 'BRICK'));
  }
  addPipe(blocks, 85, 10);

  addStairs(blocks, 91, 5, true);
  blocks.push(makeBlock(99, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 16, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 26, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 45, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 50, row: 7, kind: 'GOOMBA', dir: -1 },
    { col: 55, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 69, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 78, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 83, row: 11, kind: 'GOOMBA', dir: -1 }
  );

  return {
    id: '1-1',
    name: 'Sunny Meadow',
    cols,
    theme: SUNNY_THEME,
    flagCol: 99,
    castleCol: 104,
    blocks,
    coins,
    enemies,
  };
}

function buildStage2(): LevelDefinition {
  const cols = 118;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 20);
  addGroundSpan(blocks, 23, 44);
  addGroundSpan(blocks, 48, 72);
  addGroundSpan(blocks, 75, cols - 1);

  for (let c = 4; c <= 14; c++) {
    blocks.push(makeBlock(c, 2, 'BRICK'));
  }

  blocks.push(makeBlock(9, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(12, 8, 'BRICK'));
  blocks.push(makeBlock(13, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(14, 8, 'BRICK'));

  addPipe(blocks, 17, 10);
  coins.push({ col: 21, row: 8 }, { col: 22, row: 8 });

  for (let c = 27; c <= 34; c++) {
    blocks.push(makeBlock(c, 8, c === 30 ? 'QUESTION_COIN' : 'BRICK'));
  }
  for (let c = 29; c <= 32; c++) {
    blocks.push(makeBlock(c, 4, 'BRICK'));
    coins.push({ col: c, row: 3 });
  }

  addPipe(blocks, 38, 9);
  blocks.push(makeBlock(42, 8, 'QUESTION_MUSHROOM'));

  blocks.push(makeBlock(46, 10, 'HARD_BLOCK'));
  coins.push({ col: 46, row: 7 });

  for (let c = 53; c <= 62; c++) {
    blocks.push(makeBlock(c, 8, c % 3 === 0 ? 'QUESTION_COIN' : 'BRICK'));
  }
  addPipe(blocks, 67, 9);
  coins.push({ col: 73, row: 8 }, { col: 74, row: 8 });

  blocks.push(makeBlock(79, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(83, 7, 'BRICK'));
  blocks.push(makeBlock(84, 7, 'QUESTION_COIN'));
  blocks.push(makeBlock(85, 7, 'BRICK'));
  addPipe(blocks, 90, 10);

  addStairs(blocks, 96, 6, true);
  blocks.push(makeBlock(105, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 14, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 29, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 33, row: 7, kind: 'GOOMBA', dir: -1 },
    { col: 41, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 55, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 60, row: 7, kind: 'GOOMBA', dir: -1 },
    { col: 64, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 81, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 87, row: 11, kind: 'GOOMBA', dir: -1 }
  );

  return {
    id: '1-2',
    name: 'Starlight Cavern',
    cols,
    theme: CAVERN_THEME,
    flagCol: 105,
    castleCol: 110,
    blocks,
    coins,
    enemies,
  };
}

function buildStage3(): LevelDefinition {
  const cols = 120;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 17);
  addGroundSpan(blocks, 36, 54);
  addGroundSpan(blocks, 74, cols - 1);

  blocks.push(makeBlock(9, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(13, 9, 'HARD_BLOCK'));
  blocks.push(makeBlock(14, 9, 'HARD_BLOCK'));

  // Elevated skybridge 1 (cols 19..34)
  for (let c = 19; c <= 23; c++) {
    blocks.push(makeBlock(c, 9, 'BRICK'));
  }
  coins.push({ col: 20, row: 7 }, { col: 21, row: 7 }, { col: 22, row: 7 });

  for (let c = 26; c <= 31; c++) {
    blocks.push(makeBlock(c, 7, c === 28 ? 'QUESTION_COIN' : 'HARD_BLOCK'));
  }
  blocks.push(makeBlock(33, 9, 'HARD_BLOCK'));
  blocks.push(makeBlock(34, 9, 'HARD_BLOCK'));

  // Mid terrace
  addPipe(blocks, 41, 9);
  blocks.push(makeBlock(46, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(47, 8, 'BRICK'));
  blocks.push(makeBlock(48, 8, 'QUESTION_MUSHROOM'));
  addPipe(blocks, 51, 10);

  // Elevated skybridge 2 (cols 56..72)
  for (let c = 56; c <= 61; c++) {
    blocks.push(makeBlock(c, 9, c === 58 ? 'QUESTION_COIN' : 'BRICK'));
  }
  for (let c = 64; c <= 68; c++) {
    blocks.push(makeBlock(c, 7, 'HARD_BLOCK'));
    coins.push({ col: c, row: 5 });
  }
  for (let c = 70; c <= 72; c++) {
    blocks.push(makeBlock(c, 9, 'BRICK'));
  }

  // Final meadow stretch
  blocks.push(makeBlock(79, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(84, 8, 'BRICK'));
  blocks.push(makeBlock(85, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(86, 8, 'BRICK'));
  addPipe(blocks, 91, 9);

  addStairs(blocks, 97, 5, true);
  blocks.push(makeBlock(106, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 11, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 22, row: 8, kind: 'GOOMBA', dir: -1 },
    { col: 29, row: 6, kind: 'KOOPA', dir: -1 },
    { col: 44, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 49, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 59, row: 8, kind: 'GOOMBA', dir: -1 },
    { col: 66, row: 6, kind: 'KOOPA', dir: -1 },
    { col: 81, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 88, row: 11, kind: 'KOOPA', dir: -1 }
  );

  return {
    id: '1-3',
    name: 'Skybridge Heights',
    cols,
    theme: SKYBRIDGE_THEME,
    flagCol: 106,
    castleCol: 111,
    blocks,
    coins,
    enemies,
  };
}

function buildStage4(): LevelDefinition {
  const cols = 122;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 29);
  addGroundSpan(blocks, 32, 62);
  addGroundSpan(blocks, 66, cols - 1);

  blocks.push(makeBlock(8, 8, 'QUESTION_MUSHROOM'));
  addPipe(blocks, 13, 10);
  addPipe(blocks, 18, 9);
  addPipe(blocks, 24, 8);

  coins.push({ col: 16, row: 8 }, { col: 21, row: 7 }, { col: 22, row: 7 });

  // Gap 1
  coins.push({ col: 30, row: 8 }, { col: 31, row: 8 });

  // Pipe maze with overhead coin blocks
  addPipe(blocks, 35, 10);
  blocks.push(makeBlock(40, 8, 'BRICK'));
  blocks.push(makeBlock(41, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(42, 8, 'BRICK'));
  addPipe(blocks, 46, 9);
  blocks.push(makeBlock(51, 8, 'QUESTION_MUSHROOM'));
  addPipe(blocks, 56, 8);

  // Gap 2 bridge stone
  blocks.push(makeBlock(64, 10, 'HARD_BLOCK'));
  coins.push({ col: 64, row: 7 });

  // Rapid pipe & staircase sequence
  addPipe(blocks, 71, 10);
  addPipe(blocks, 77, 9);
  blocks.push(makeBlock(82, 7, 'QUESTION_COIN'));
  blocks.push(makeBlock(83, 7, 'QUESTION_COIN'));
  addPipe(blocks, 88, 9);
  addPipe(blocks, 94, 10);

  addStairs(blocks, 100, 5, true);
  blocks.push(makeBlock(109, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 16, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 21, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 39, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 44, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 50, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 54, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 75, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 83, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 92, row: 11, kind: 'KOOPA', dir: -1 }
  );

  return {
    id: '1-4',
    name: 'Warp Pipe Valley',
    cols,
    theme: PIPE_VALLEY_THEME,
    flagCol: 109,
    castleCol: 114,
    blocks,
    coins,
    enemies,
  };
}

function buildStage5(): LevelDefinition {
  const cols = 124;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 22);
  addGroundSpan(blocks, 26, 46);
  addGroundSpan(blocks, 50, 76);
  addGroundSpan(blocks, 80, cols - 1);

  blocks.push(makeBlock(8, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(12, 8, 'BRICK'));
  blocks.push(makeBlock(13, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(14, 8, 'BRICK'));
  addStairs(blocks, 18, 3, true);

  // Gap 1 stepping platform
  blocks.push(makeBlock(24, 9, 'HARD_BLOCK'));
  coins.push({ col: 24, row: 7 });

  // Upper & lower split canyon path
  for (let c = 29; c <= 42; c++) {
    blocks.push(makeBlock(c, 8, c === 35 ? 'QUESTION_MUSHROOM' : 'BRICK'));
  }
  coins.push(
    { col: 32, row: 6 },
    { col: 33, row: 6 },
    { col: 38, row: 6 },
    { col: 39, row: 6 }
  );
  addPipe(blocks, 44, 10);

  // Gap 2
  blocks.push(makeBlock(48, 9, 'HARD_BLOCK'));
  coins.push({ col: 48, row: 7 });

  // Mid canyon arches
  addStairs(blocks, 53, 3, true);
  addStairs(blocks, 56, 3, false);
  blocks.push(makeBlock(62, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(65, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(68, 8, 'QUESTION_MUSHROOM'));
  addPipe(blocks, 72, 9);

  // Gap 3
  blocks.push(makeBlock(78, 9, 'HARD_BLOCK'));
  coins.push({ col: 78, row: 7 });

  // Final canyon sprint
  for (let c = 84; c <= 91; c++) {
    blocks.push(makeBlock(c, 8, c % 2 === 0 ? 'BRICK' : 'QUESTION_COIN'));
  }
  addPipe(blocks, 95, 10);
  addStairs(blocks, 101, 6, true);
  blocks.push(makeBlock(111, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 13, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 31, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 36, row: 7, kind: 'GOOMBA', dir: -1 },
    { col: 40, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 61, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 66, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 70, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 86, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 90, row: 11, kind: 'KOOPA', dir: -1 }
  );

  return {
    id: '1-5',
    name: 'Crimson Canyon',
    cols,
    theme: CANYON_THEME,
    flagCol: 111,
    castleCol: 116,
    blocks,
    coins,
    enemies,
  };
}

function buildStage6(): LevelDefinition {
  const cols = 126;
  const blocks: TileBlock[] = [];
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];

  addGroundSpan(blocks, 0, 18);
  addGroundSpan(blocks, 22, 34);
  addGroundSpan(blocks, 49, 68);
  addGroundSpan(blocks, 83, cols - 1);

  blocks.push(makeBlock(8, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(11, 8, 'QUESTION_COIN'));
  addPipe(blocks, 15, 10);

  coins.push({ col: 19, row: 8 }, { col: 20, row: 8 }, { col: 21, row: 8 });

  addStairs(blocks, 26, 3, true);
  blocks.push(makeBlock(31, 8, 'QUESTION_COIN'));

  for (let c = 36; c <= 40; c++) {
    blocks.push(makeBlock(c, 9, 'HARD_BLOCK'));
  }
  coins.push({ col: 38, row: 7 }, { col: 39, row: 7 });

  for (let c = 43; c <= 47; c++) {
    blocks.push(makeBlock(c, 7, c === 45 ? 'QUESTION_MUSHROOM' : 'BRICK'));
  }

  addPipe(blocks, 54, 9);
  blocks.push(makeBlock(59, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(60, 8, 'BRICK'));
  blocks.push(makeBlock(61, 8, 'QUESTION_COIN'));
  addPipe(blocks, 65, 10);

  for (let c = 70; c <= 74; c++) {
    blocks.push(makeBlock(c, 9, 'BRICK'));
  }
  for (let c = 77; c <= 81; c++) {
    blocks.push(makeBlock(c, 8, 'HARD_BLOCK'));
    coins.push({ col: c, row: 6 });
  }

  blocks.push(makeBlock(87, 8, 'QUESTION_MUSHROOM'));
  blocks.push(makeBlock(92, 8, 'BRICK'));
  blocks.push(makeBlock(93, 8, 'QUESTION_COIN'));
  blocks.push(makeBlock(94, 8, 'BRICK'));

  addStairs(blocks, 102, 6, true);
  blocks.push(makeBlock(112, 11, 'HARD_BLOCK'));

  enemies.push(
    { col: 12, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 24, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 38, row: 8, kind: 'GOOMBA', dir: -1 },
    { col: 51, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 58, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 62, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 72, row: 8, kind: 'GOOMBA', dir: -1 },
    { col: 79, row: 7, kind: 'KOOPA', dir: -1 },
    { col: 90, row: 11, kind: 'KOOPA', dir: -1 },
    { col: 96, row: 11, kind: 'GOOMBA', dir: -1 },
    { col: 100, row: 11, kind: 'KOOPA', dir: -1 }
  );

  return {
    id: '1-6',
    name: 'Twilight Fortress',
    cols,
    theme: FORTRESS_THEME,
    flagCol: 112,
    castleCol: 117,
    blocks,
    coins,
    enemies,
  };
}

export const LEVELS: LevelDefinition[] = [
  buildStage1(),
  buildStage2(),
  buildStage3(),
  buildStage4(),
  buildStage5(),
  buildStage6(),
];

export function cloneLevelBlocks(level: LevelDefinition): TileBlock[] {
  return level.blocks.map((b) => ({ ...b }));
}
