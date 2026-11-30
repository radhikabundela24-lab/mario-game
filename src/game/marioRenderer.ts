import {
  CoinItem,
  EnemyEntity,
  FloatingScore,
  LevelDefinition,
  MushroomItem,
  Particle,
  TILE,
  TileBlock,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './marioLevels';
import { MarioOutfit, OutfitEnemyColors, OutfitWorldTheme } from './marioOutfits';

export interface PlayerRenderState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  isSuper: boolean;
  invulnTimer: number;
  walkPhase: number;
  slidingFlag: boolean;
}

export interface RenderContextData {
  level: LevelDefinition;
  blocks: TileBlock[];
  coins: CoinItem[];
  mushrooms: MushroomItem[];
  enemies: EnemyEntity[];
  particles: Particle[];
  floatingScores: FloatingScore[];
  player: PlayerRenderState;
  outfit: MarioOutfit;
  cameraX: number;
  flagDropY: number;
  timeSec: number;
}

export function renderMarioWorld(ctx: CanvasRenderingContext2D, data: RenderContextData): void {
  const { level, cameraX, timeSec, outfit } = data;
  const { theme } = level;
  const skyTheme = outfit.worldTheme;

  // 1. Sky gradient driven by Mario's active outfit
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  skyGrad.addColorStop(0, skyTheme.skyTop);
  skyGrad.addColorStop(1, skyTheme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // 2. Parallax background (stars/clouds + distant hills)
  drawBackgroundScenery(ctx, skyTheme, cameraX, timeSec);

  ctx.save();
  ctx.translate(-Math.round(cameraX), 0);

  // 3. Castle & Flagpole behind player
  drawCastle(ctx, level.castleCol * TILE, 12 * TILE);
  drawFlagpole(ctx, level.flagCol * TILE + TILE / 2, 11 * TILE, data.flagDropY);

  // 4. Blocks (visible in camera frustum)
  const minCol = Math.max(0, Math.floor(cameraX / TILE) - 1);
  const maxCol = Math.min(level.cols - 1, Math.ceil((cameraX + VIEW_WIDTH) / TILE) + 1);

  for (const block of data.blocks) {
    if (block.col < minCol || block.col > maxCol) continue;
    drawBlock(ctx, block, theme, timeSec);
  }

  // 5. Coins
  for (const coin of data.coins) {
    if (coin.collected) continue;
    if (coin.x < cameraX - TILE || coin.x > cameraX + VIEW_WIDTH + TILE) continue;
    drawCoin(ctx, coin.x, coin.y, timeSec);
  }

  // 6. Mushrooms
  for (const mush of data.mushrooms) {
    if (!mush.active) continue;
    drawMushroom(ctx, mush);
  }

  // 7. Enemies (animals colored by active outfit)
  for (const enemy of data.enemies) {
    if (!enemy.alive && enemy.squashedTimer <= 0) continue;
    if (enemy.x + enemy.w < cameraX - TILE || enemy.x > cameraX + VIEW_WIDTH + TILE) continue;
    drawEnemy(ctx, enemy, outfit.enemyColors, timeSec);
  }

  // 8. Player
  drawPlayer(ctx, data.player, data.outfit);

  // 9. Particles & Floating Scores
  for (const p of data.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const fs of data.floatingScores) {
    ctx.globalAlpha = Math.min(1, fs.life * 1.6);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(fs.text, Math.round(fs.x) + 1, Math.round(fs.y) + 1);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(fs.text, Math.round(fs.x), Math.round(fs.y));
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawBackgroundScenery(
  ctx: CanvasRenderingContext2D,
  theme: OutfitWorldTheme,
  cameraX: number,
  timeSec: number
): void {
  if (theme.isNight) {
    // Subtle twinkling stars
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197 + 41) % (VIEW_WIDTH + 300)) - ((cameraX * 0.12) % (VIEW_WIDTH + 300));
      const wrappedX = sx < 0 ? sx + VIEW_WIDTH + 300 : sx;
      if (wrappedX > VIEW_WIDTH) continue;
      const sy = 26 + ((i * 83) % 210);
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(timeSec * 1.8 + i));
      ctx.globalAlpha = twinkle;
      const size = i % 4 === 0 ? 3 : 2;
      ctx.fillRect(Math.round(wrappedX), sy, size, size);
    }
    ctx.globalAlpha = 1;
  } else {
    // Crisp layered white clouds
    const cloudSpan = 1200;
    const parallax = cameraX * 0.22;
    for (let i = 0; i < 6; i++) {
      let cx = ((i * 230 + 60 - parallax) % cloudSpan);
      if (cx < -120) cx += cloudSpan;
      if (cx > VIEW_WIDTH + 80) continue;
      const cy = 54 + (i % 3) * 38;
      drawCloud(ctx, cx, cy);
    }
  }

  // Rolling distant hills
  const hillSpan = 960;
  const hillParallax = cameraX * 0.38;
  for (let i = 0; i < 5; i++) {
    let hx = ((i * 250 - 30 - hillParallax) % hillSpan);
    if (hx < -200) hx += hillSpan;
    if (hx > VIEW_WIDTH + 120) continue;

    const width = i % 2 === 0 ? 180 : 130;
    const height = i % 2 === 0 ? 96 : 66;
    const baseY = 12 * TILE;

    ctx.fillStyle = theme.hillColor;
    ctx.beginPath();
    ctx.moveTo(hx, baseY);
    ctx.quadraticCurveTo(hx + width / 2, baseY - height * 1.65, hx + width, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle ridge highlight
    ctx.fillStyle = theme.hillHighlight;
    ctx.beginPath();
    ctx.moveTo(hx + width * 0.25, baseY);
    ctx.quadraticCurveTo(hx + width * 0.5, baseY - height * 1.1, hx + width * 0.72, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.arc(x + 18, y - 6, 20, 0, Math.PI * 2);
  ctx.arc(x + 38, y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x, y, 38, 16);
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  block: TileBlock,
  theme: LevelDefinition['theme'],
  timeSec: number
): void {
  const x = block.col * TILE;
  const y = block.row * TILE + Math.round(block.bumpOffset);

  switch (block.kind) {
    case 'GROUND': {
      ctx.fillStyle = theme.groundFill;
      ctx.fillRect(x, y, TILE, TILE);
      // Top grass/crust cap on row 12
      if (block.row === 12) {
        ctx.fillStyle = theme.groundTop;
        ctx.fillRect(x, y, TILE, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, TILE, 2);
      }
      // Subtle pebble texture
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x + 6, y + 14, 6, 4);
      ctx.fillRect(x + 20, y + 22, 5, 4);
      break;
    }

    case 'BRICK': {
      ctx.fillStyle = theme.brickFill;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = theme.brickMortar;
      ctx.fillRect(x, y + 15, TILE, 2);
      ctx.fillRect(x, y + 30, TILE, 2);
      ctx.fillRect(x + 15, y, 2, 15);
      ctx.fillRect(x + 7, y + 17, 2, 13);
      ctx.fillRect(x + 24, y + 17, 2, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y, TILE, 2);
      break;
    }

    case 'QUESTION_COIN':
    case 'QUESTION_MUSHROOM': {
      const pulse = 0.88 + 0.12 * Math.sin(timeSec * 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

      // Corner rivets
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 4, y + 4, 3, 3);
      ctx.fillRect(x + TILE - 7, y + 4, 3, 3);
      ctx.fillRect(x + 4, y + TILE - 7, 3, 3);
      ctx.fillRect(x + TILE - 7, y + TILE - 7, 3, 3);

      // Question mark
      ctx.fillStyle = '#78350f';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + TILE / 2 + 1, y + TILE / 2 + 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('?', x + TILE / 2, y + TILE / 2 + 1);
      ctx.textBaseline = 'alphabetic';
      break;
    }

    case 'USED_BLOCK': {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 5, y + 5, 3, 3);
      ctx.fillRect(x + TILE - 8, y + 5, 3, 3);
      ctx.fillRect(x + 5, y + TILE - 8, 3, 3);
      ctx.fillRect(x + TILE - 8, y + TILE - 8, 3, 3);
      break;
    }

    case 'HARD_BLOCK': {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x + 3, y + 3, TILE - 6, 2);
      break;
    }

    case 'PIPE_TOP_LEFT':
    case 'PIPE_TOP_RIGHT': {
      const isLeft = block.kind === 'PIPE_TOP_LEFT';
      ctx.fillStyle = '#15803d';
      ctx.fillRect(x, y, TILE, TILE);
      // Lip rim highlight & shadow
      ctx.fillStyle = isLeft ? '#4ade80' : '#22c55e';
      ctx.fillRect(isLeft ? x + 4 : x, y + 3, isLeft ? 10 : 6, TILE - 6);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(x, y, TILE, 3);
      ctx.fillRect(x, y + TILE - 3, TILE, 3);
      if (isLeft) {
        ctx.fillRect(x, y, 3, TILE);
      } else {
        ctx.fillRect(x + TILE - 3, y, 3, TILE);
      }
      break;
    }

    case 'PIPE_BODY_LEFT':
    case 'PIPE_BODY_RIGHT': {
      const isLeft = block.kind === 'PIPE_BODY_LEFT';
      const bodyX = isLeft ? x + 3 : x;
      const bodyW = TILE - 3;
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(bodyX, y, bodyW, TILE);
      ctx.fillStyle = isLeft ? '#4ade80' : '#15803d';
      ctx.fillRect(isLeft ? bodyX + 4 : bodyX + 10, y, isLeft ? 8 : TILE - 13, TILE);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(isLeft ? bodyX : x + TILE - 6, y, 3, TILE);
      break;
    }
  }
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number): void {
  const spinWidth = Math.max(3, Math.abs(Math.cos(timeSec * 5 + x * 0.05)) * 10);
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(cx, cy, spinWidth, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (spinWidth > 5) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - 1.5, cy - 6, 3, 12);
  }
}

function drawMushroom(ctx: CanvasRenderingContext2D, mush: MushroomItem): void {
  const x = Math.round(mush.x);
  const y = Math.round(mush.y);
  const w = mush.w;
  const h = mush.h;

  // Stem
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x + 6, y + h * 0.45, w - 12, h * 0.55);

  // Eyes
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 10, y + h * 0.56, 2.5, 5);
  ctx.fillRect(x + w - 12.5, y + h * 0.56, 2.5, 5);

  // Red cap
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.46, w * 0.48, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // White spots
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w * 0.3, y + h * 0.28, 3.5, 0, Math.PI * 2);
  ctx.arc(x + w * 0.68, y + h * 0.3, 3.5, 0, Math.PI * 2);
  ctx.arc(x + w * 0.5, y + h * 0.16, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  colors: OutfitEnemyColors,
  timeSec: number
): void {
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y);
  const w = enemy.w;
  const h = enemy.h;

  if (!enemy.alive) {
    // Squashed pancake
    ctx.fillStyle = enemy.kind === 'GOOMBA' ? colors.goombaSquashed : colors.koopaSquashed;
    ctx.fillRect(x, y + h - 8, w, 8);
    return;
  }

  const step = Math.sin(timeSec * 10) > 0 ? 2 : -2;

  if (enemy.kind === 'GOOMBA') {
    // Mushroom head
    ctx.fillStyle = colors.goombaCap;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h * 0.62);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w - 2, y + h * 0.62);
    ctx.closePath();
    ctx.fill();

    // Stem & feet
    ctx.fillStyle = colors.goombaStem;
    ctx.fillRect(x + 7, y + h * 0.58, w - 14, h * 0.25);

    ctx.fillStyle = colors.goombaFeet;
    ctx.fillRect(x + 4 + (step > 0 ? 2 : 0), y + h - 6, 9, 6);
    ctx.fillRect(x + w - 13 + (step < 0 ? -2 : 0), y + h - 6, 9, 6);

    // Angry brows & eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 7, y + h * 0.32, 5, 6);
    ctx.fillRect(x + w - 12, y + h * 0.32, 5, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 9, y + h * 0.36, 2.5, 4);
    ctx.fillRect(x + w - 11.5, y + h * 0.36, 2.5, 4);
  } else {
    // Koopa shell walker
    const facingRight = enemy.vx >= 0;
    // Shell
    ctx.fillStyle = colors.koopaShell;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.55, w * 0.44, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.koopaRim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Head
    const headX = facingRight ? x + w - 10 : x + 2;
    ctx.fillStyle = colors.koopaHead;
    ctx.fillRect(headX, y + 4, 9, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(facingRight ? headX + 5 : headX + 1, y + 7, 2.5, 3);

    // Feet
    ctx.fillStyle = colors.koopaFeet;
    ctx.fillRect(x + 5 + step, y + h - 6, 8, 6);
    ctx.fillRect(x + w - 13 - step, y + h - 6, 8, 6);
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerRenderState,
  outfit: MarioOutfit
): void {
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
    return;
  }

  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const w = p.w;
  const h = p.h;
  const isSuper = p.isSuper;

  ctx.save();
  if (p.facing === -1) {
    ctx.translate(x + w / 2, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(x + w / 2), 0);
  }

  const headH = isSuper ? 16 : 12;
  const bodyTop = y + headH;
  const bodyH = h - headH - 6;
  const stride = p.onGround ? Math.sin(p.walkPhase) * 3.5 : 3;

  // Boots
  ctx.fillStyle = outfit.boots;
  if (p.onGround) {
    ctx.fillRect(x + 3 + stride, y + h - 6, 9, 6);
    ctx.fillRect(x + w - 12 - stride, y + h - 6, 9, 6);
  } else {
    ctx.fillRect(x + 2, y + h - 7, 9, 6);
    ctx.fillRect(x + w - 10, y + h - 5, 9, 5);
  }

  // Shirt & Overalls
  ctx.fillStyle = outfit.shirt;
  ctx.fillRect(x + 3, bodyTop, w - 6, Math.round(bodyH * 0.48));

  ctx.fillStyle = outfit.overalls;
  ctx.fillRect(x + 4, bodyTop + Math.round(bodyH * 0.35), w - 8, Math.round(bodyH * 0.68));
  // Overall straps / jacket lapels
  ctx.fillRect(x + 6, bodyTop, 3, Math.round(bodyH * 0.45));
  ctx.fillRect(x + w - 10, bodyTop, 3, Math.round(bodyH * 0.45));

  // Buttons
  ctx.fillStyle = outfit.buttons;
  ctx.fillRect(x + 6, bodyTop + Math.round(bodyH * 0.42), 2.5, 2.5);
  ctx.fillRect(x + w - 10, bodyTop + Math.round(bodyH * 0.42), 2.5, 2.5);

  // Tuxedo bow tie detail
  if (outfit.accessory === 'bowtie') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + w / 2 - 2, bodyTop + 1, 6, 3);
  }

  // Face
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 4, y + Math.round(headH * 0.38), w - 7, Math.round(headH * 0.62));

  // Eye & Mustache
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + w - 8, y + Math.round(headH * 0.48), 2.5, 3.5);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + w - 10, y + Math.round(headH * 0.78), 7, 2.5);

  // Cap / Hat + Visor
  ctx.fillStyle = outfit.cap;
  ctx.fillRect(x + 3, y, w - 6, Math.round(headH * 0.44));
  ctx.fillStyle = outfit.visor;
  ctx.fillRect(x + 5, y + Math.round(headH * 0.25), w - 2, 3.5);

  if (outfit.accessory === 'hardhat') {
    // Hard hat top ridge
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 7, y - 2, w - 14, 3);
  }

  // Emblem badge on cap
  ctx.fillStyle = outfit.emblem;
  ctx.fillRect(x + w - 11, y + 2, 4, 3);

  ctx.restore();
}

function drawFlagpole(
  ctx: CanvasRenderingContext2D,
  poleX: number,
  groundY: number,
  flagDropProgress: number
): void {
  const poleHeight = TILE * 7.5;
  const topY = groundY - poleHeight;

  // Pole shaft
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(poleX - 2, topY, 4, poleHeight);

  // Gold finial orb
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(poleX, topY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Pennant flag sliding smoothly from top to bottom
  const flagY = topY + 10 + flagDropProgress * (poleHeight - 44);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(poleX - 2, flagY);
  ctx.lineTo(poleX - 34, flagY + 12);
  ctx.lineTo(poleX - 2, flagY + 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(poleX - 13, flagY + 12, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCastle(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  const w = TILE * 4;
  const h = TILE * 3.5;
  const topY = groundY - h;

  // Main brick keep
  ctx.fillStyle = '#b45309';
  ctx.fillRect(x, topY + 24, w, h - 24);

  // Upper turret
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(x + TILE * 0.75, topY, TILE * 2.5, 32);

  // Battlements
  ctx.fillStyle = '#9a3412';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + i * 32 + 4, topY + 16, 16, 10);
  }
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x + TILE * 0.75 + i * 26 + 4, topY - 8, 14, 10);
  }

  // Arched castle doorway
  ctx.fillStyle = '#0f172a';
  const doorW = 34;
  const doorH = 44;
  const doorX = x + w / 2 - doorW / 2;
  const doorY = groundY - doorH;
  ctx.fillRect(doorX, doorY + 14, doorW, doorH - 14);
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2, doorY + 14, doorW / 2, Math.PI, 0);
  ctx.fill();
}
