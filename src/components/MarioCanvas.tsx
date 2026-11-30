import { useEffect, useRef } from 'react';
import {
  cloneLevelBlocks,
  CoinItem,
  EnemyEntity,
  FloatingScore,
  GameScreenState,
  LEVELS,
  MushroomItem,
  Particle,
  TILE,
  TileBlock,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../game/marioLevels';
import { MarioOutfit, OutfitId } from '../game/marioOutfits';
import { PlayerRenderState, renderMarioWorld } from '../game/marioRenderer';
import { OutfitSelector } from './OutfitSelector';
import { StageSelector } from './StageSelector';
import {
  playBreakBrickSound,
  playBumpSound,
  playCoinSound,
  playGameOverSound,
  playHurtSound,
  playJumpSound,
  playLevelClearSound,
  playPowerUpSound,
  playStompSound,
} from '../utils/marioSound';
import { InputState } from './TouchControls';

export interface HudStats {
  score: number;
  coins: number;
  lives: number;
  worldIndex: number;
  isSuper: boolean;
}

interface MarioCanvasProps {
  screenState: GameScreenState;
  worldIndex: number;
  runNonce: number;
  respawnNonce: number;
  soundEnabled: boolean;
  outfit: MarioOutfit;
  isWardrobeOpen: boolean;
  isStagesOpen: boolean;
  completedStageIds: string[];
  inputRef: React.MutableRefObject<InputState>;
  onStatsChange: (updater: (prev: HudStats) => HudStats) => void;
  onStateChange: (next: GameScreenState) => void;
  onPlayerDied: () => boolean;
  onSelectOutfit: (id: OutfitId) => void;
  onCloseWardrobe: () => void;
  onSelectStage: (index: number) => void;
  onOpenStages: () => void;
  onCloseStages: () => void;
  onStartGame: () => void;
  onNextLevel: () => void;
  onRestartGame: () => void;
}

const GRAVITY = 1680;
const MAX_FALL_SPEED = 780;
const MOVE_ACCEL = 1950;
const AIR_ACCEL = 1350;
const GROUND_FRICTION = 1850;
const MAX_RUN_SPEED = 245;
const JUMP_VELOCITY = -605;
const SMALL_W = 24;
const SMALL_H = 30;
const SUPER_W = 26;
const SUPER_H = 48;

export function MarioCanvas({
  screenState,
  worldIndex,
  runNonce,
  respawnNonce,
  soundEnabled,
  outfit,
  isWardrobeOpen,
  isStagesOpen,
  completedStageIds,
  inputRef,
  onStatsChange,
  onStateChange,
  onPlayerDied,
  onSelectOutfit,
  onCloseWardrobe,
  onSelectStage,
  onOpenStages,
  onCloseStages,
  onStartGame,
  onNextLevel,
  onRestartGame,
}: MarioCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenStateRef = useRef<GameScreenState>(screenState);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const outfitRef = useRef<MarioOutfit>(outfit);
  const wardrobeOpenRef = useRef<boolean>(isWardrobeOpen);
  const stagesOpenRef = useRef<boolean>(isStagesOpen);

  useEffect(() => {
    screenStateRef.current = screenState;
  }, [screenState]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    outfitRef.current = outfit;
  }, [outfit]);

  useEffect(() => {
    wardrobeOpenRef.current = isWardrobeOpen;
  }, [isWardrobeOpen]);

  useEffect(() => {
    stagesOpenRef.current = isStagesOpen;
  }, [isStagesOpen]);

  // Persistent world simulation ref reset on worldIndex / runNonce / respawnNonce
  const simRef = useRef<{
    blocks: TileBlock[];
    blockMap: Map<string, TileBlock>;
    coins: CoinItem[];
    mushrooms: MushroomItem[];
    enemies: EnemyEntity[];
    particles: Particle[];
    floatingScores: FloatingScore[];
    player: PlayerRenderState;
    cameraX: number;
    coyoteTimer: number;
    jumpBufferTimer: number;
    flagSliding: boolean;
    flagProgress: number;
    nextEntityId: number;
    timeSec: number;
    levelEnded: boolean;
  } | null>(null);

  const buildWorldSimulation = (idx: number) => {
    const level = LEVELS[idx] ?? LEVELS[0];
    const blocks = cloneLevelBlocks(level);
    const blockMap = new Map<string, TileBlock>();
    for (const b of blocks) {
      blockMap.set(`${b.col},${b.row}`, b);
    }

    let idCounter = 1;
    const coins: CoinItem[] = level.coins.map((c) => ({
      id: idCounter++,
      x: c.col * TILE,
      y: c.row * TILE,
      collected: false,
    }));

    const enemies: EnemyEntity[] = level.enemies.map((e) => ({
      id: idCounter++,
      kind: e.kind,
      x: e.col * TILE + 2,
      y: e.row * TILE + (e.kind === 'KOOPA' ? -4 : 2),
      w: 28,
      h: e.kind === 'KOOPA' ? 36 : 30,
      vx: (e.dir ?? -1) * (e.kind === 'KOOPA' ? 74 : 62),
      vy: 0,
      alive: true,
      squashedTimer: 0,
    }));

    simRef.current = {
      blocks,
      blockMap,
      coins,
      mushrooms: [],
      enemies,
      particles: [],
      floatingScores: [],
      player: {
        x: 2 * TILE,
        y: 12 * TILE - SMALL_H,
        w: SMALL_W,
        h: SMALL_H,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: true,
        isSuper: false,
        invulnTimer: 0,
        walkPhase: 0,
        slidingFlag: false,
      },
      cameraX: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      flagSliding: false,
      flagProgress: 0,
      nextEntityId: idCounter,
      timeSec: 0,
      levelEnded: false,
    };
  };

  useEffect(() => {
    buildWorldSimulation(worldIndex);
  }, [worldIndex, runNonce, respawnNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTimestamp = performance.now();

    const addFloatingScore = (x: number, y: number, text: string) => {
      if (!simRef.current) return;
      simRef.current.floatingScores.push({ x, y, text, life: 0.75 });
    };

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 160
    ) => {
      if (!simRef.current) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const mag = speed * (0.5 + Math.random() * 0.65);
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 120,
          size: 5 + Math.floor(Math.random() * 4),
          color,
          life: 0.45 + Math.random() * 0.2,
          maxLife: 0.65,
        });
      }
    };

    const handlePlayerDeath = () => {
      if (!simRef.current || simRef.current.levelEnded) return;
      simRef.current.levelEnded = true;
      const willRespawn = onPlayerDied();
      if (willRespawn) {
        playHurtSound(soundEnabledRef.current);
      } else {
        playGameOverSound(soundEnabledRef.current);
      }
    };

    const stepSimulation = (dt: number) => {
      const sim = simRef.current;
      const level = LEVELS[worldIndex] ?? LEVELS[0];
      if (!sim) return;

      sim.timeSec += dt;

      // Update block bump spring animations
      for (const b of sim.blocks) {
        if (b.bumpOffset !== 0 || b.bumpVel !== 0) {
          b.bumpOffset += b.bumpVel * dt;
          b.bumpVel += 980 * dt;
          if (b.bumpOffset >= 0) {
            b.bumpOffset = 0;
            b.bumpVel = 0;
          }
        }
      }

      // Update particles & floating score popups
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += GRAVITY * 0.75 * dt;
        p.life -= dt;
        if (p.life <= 0) sim.particles.splice(i, 1);
      }

      for (let i = sim.floatingScores.length - 1; i >= 0; i--) {
        const fs = sim.floatingScores[i];
        fs.y -= 42 * dt;
        fs.life -= dt;
        if (fs.life <= 0) sim.floatingScores.splice(i, 1);
      }

      if (
        screenStateRef.current !== 'PLAYING' ||
        sim.levelEnded ||
        wardrobeOpenRef.current ||
        stagesOpenRef.current
      ) {
        return;
      }

      const p = sim.player;

      // Handle flagpole slide celebration
      if (sim.flagSliding) {
        sim.flagProgress = Math.min(1, sim.flagProgress + dt * 1.15);
        const targetY = 11 * TILE - p.h;
        p.y = Math.min(targetY, p.y + 185 * dt);
        if (sim.flagProgress >= 1 && p.y >= targetY && !sim.levelEnded) {
          sim.levelEnded = true;
          const isFinalWorld = worldIndex >= LEVELS.length - 1;
          onStateChange(isFinalWorld ? 'VICTORY' : 'LEVEL_CLEAR');
        }
        return;
      }

      if (p.invulnTimer > 0) {
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      }

      const input = inputRef.current;

      // Jump buffer & coyote time
      if (input.jumpPressed) {
        sim.jumpBufferTimer = 0.11;
        input.jumpPressed = false;
      } else if (sim.jumpBufferTimer > 0) {
        sim.jumpBufferTimer = Math.max(0, sim.jumpBufferTimer - dt);
      }

      if (p.onGround) {
        sim.coyoteTimer = 0.085;
      } else if (sim.coyoteTimer > 0) {
        sim.coyoteTimer = Math.max(0, sim.coyoteTimer - dt);
      }

      // Horizontal movement
      const accel = p.onGround ? MOVE_ACCEL : AIR_ACCEL;
      if (input.left && !input.right) {
        p.vx -= accel * dt;
        p.facing = -1;
      } else if (input.right && !input.left) {
        p.vx += accel * dt;
        p.facing = 1;
      } else {
        // Apply friction
        const friction = GROUND_FRICTION * dt;
        if (Math.abs(p.vx) <= friction) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * friction;
        }
      }

      if (p.vx > MAX_RUN_SPEED) p.vx = MAX_RUN_SPEED;
      if (p.vx < -MAX_RUN_SPEED) p.vx = -MAX_RUN_SPEED;

      if (p.onGround && Math.abs(p.vx) > 12) {
        p.walkPhase += Math.abs(p.vx) * dt * 0.075;
      } else if (Math.abs(p.vx) <= 12) {
        p.walkPhase = 0;
      }

      // Execute buffered jump
      if (sim.jumpBufferTimer > 0 && sim.coyoteTimer > 0) {
        p.vy = JUMP_VELOCITY;
        p.onGround = false;
        sim.coyoteTimer = 0;
        sim.jumpBufferTimer = 0;
        playJumpSound(soundEnabledRef.current, p.isSuper);
      }

      // Variable jump height when releasing jump early
      if (!input.jumpHeld && p.vy < -210) {
        p.vy *= 0.65;
      }

      // Horizontal step & AABB tile collision
      p.x += p.vx * dt;
      if (p.x < 0) {
        p.x = 0;
        p.vx = 0;
      }
      const maxWorldX = level.cols * TILE - p.w;
      if (p.x > maxWorldX) {
        p.x = maxWorldX;
        p.vx = 0;
      }

      const leftColX = Math.floor(p.x / TILE);
      const rightColX = Math.floor((p.x + p.w - 0.01) / TILE);
      const topRowX = Math.floor(p.y / TILE);
      const bottomRowX = Math.floor((p.y + p.h - 0.01) / TILE);

      for (let r = topRowX; r <= bottomRowX; r++) {
        for (let c = leftColX; c <= rightColX; c++) {
          const block = sim.blockMap.get(`${c},${r}`);
          if (!block) continue;
          const bx = c * TILE;
          if (p.vx > 0) {
            p.x = bx - p.w;
            p.vx = 0;
          } else if (p.vx < 0) {
            p.x = bx + TILE;
            p.vx = 0;
          }
        }
      }

      // Vertical step & AABB tile collision
      const prevBottom = p.y + p.h;
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
      p.y += p.vy * dt;
      p.onGround = false;

      const leftColY = Math.floor((p.x + 1) / TILE);
      const rightColY = Math.floor((p.x + p.w - 1.01) / TILE);
      const topRowY = Math.floor(p.y / TILE);
      const bottomRowY = Math.floor((p.y + p.h - 0.01) / TILE);

      if (p.vy >= 0) {
        for (let c = leftColY; c <= rightColY; c++) {
          const block = sim.blockMap.get(`${c},${bottomRowY}`);
          if (block) {
            p.y = bottomRowY * TILE - p.h;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      } else {
        // Head bump check
        let bumpedBlock: TileBlock | null = null;
        let closestDist = Infinity;
        const playerCenterX = p.x + p.w / 2;

        for (let c = leftColY; c <= rightColY; c++) {
          const block = sim.blockMap.get(`${c},${topRowY}`);
          if (block) {
            const dist = Math.abs(c * TILE + TILE / 2 - playerCenterX);
            if (dist < closestDist) {
              closestDist = dist;
              bumpedBlock = block;
            }
          }
        }

        if (bumpedBlock) {
          p.y = (topRowY + 1) * TILE;
          p.vy = 40;

          if (bumpedBlock.kind === 'QUESTION_COIN') {
            bumpedBlock.kind = 'USED_BLOCK';
            bumpedBlock.bumpVel = -140;
            playCoinSound(soundEnabledRef.current);
            spawnParticles(
              bumpedBlock.col * TILE + TILE / 2,
              bumpedBlock.row * TILE - 4,
              '#fde047',
              6,
              140
            );
            addFloatingScore(
              bumpedBlock.col * TILE + TILE / 2,
              bumpedBlock.row * TILE - 8,
              '+100'
            );
            onStatsChange((prev) => ({
              ...prev,
              coins: prev.coins + 1,
              score: prev.score + 100,
            }));
          } else if (bumpedBlock.kind === 'QUESTION_MUSHROOM') {
            bumpedBlock.kind = 'USED_BLOCK';
            bumpedBlock.bumpVel = -140;
            playPowerUpSound(soundEnabledRef.current);
            sim.mushrooms.push({
              id: sim.nextEntityId++,
              x: bumpedBlock.col * TILE + 2,
              y: bumpedBlock.row * TILE,
              w: 28,
              h: 28,
              vx: 85,
              vy: 0,
              emergeRemaining: TILE,
              active: true,
            });
          } else if (bumpedBlock.kind === 'BRICK') {
            if (p.isSuper) {
              // Break brick!
              sim.blockMap.delete(`${bumpedBlock.col},${bumpedBlock.row}`);
              const idxInArr = sim.blocks.indexOf(bumpedBlock);
              if (idxInArr !== -1) sim.blocks.splice(idxInArr, 1);
              playBreakBrickSound(soundEnabledRef.current);
              spawnParticles(
                bumpedBlock.col * TILE + TILE / 2,
                bumpedBlock.row * TILE + TILE / 2,
                level.theme.brickFill,
                8,
                210
              );
              onStatsChange((prev) => ({ ...prev, score: prev.score + 50 }));
            } else {
              bumpedBlock.bumpVel = -125;
              playBumpSound(soundEnabledRef.current);
            }
          } else {
            playBumpSound(soundEnabledRef.current);
          }

          // Knock off any enemy standing directly on the bumped block
          const blockX = bumpedBlock.col * TILE;
          const blockY = bumpedBlock.row * TILE;
          for (const enemy of sim.enemies) {
            if (!enemy.alive) continue;
            if (
              enemy.x + enemy.w > blockX &&
              enemy.x < blockX + TILE &&
              Math.abs(enemy.y + enemy.h - blockY) < 8
            ) {
              enemy.alive = false;
              enemy.squashedTimer = 0.35;
              addFloatingScore(enemy.x + enemy.w / 2, enemy.y, '+100');
              onStatsChange((prev) => ({ ...prev, score: prev.score + 100 }));
            }
          }
        }
      }

      // Pitfall check
      if (p.y > VIEW_HEIGHT + 44) {
        handlePlayerDeath();
        return;
      }

      // Coin pickups
      for (const coin of sim.coins) {
        if (coin.collected) continue;
        if (
          p.x < coin.x + TILE - 4 &&
          p.x + p.w > coin.x + 4 &&
          p.y < coin.y + TILE - 4 &&
          p.y + p.h > coin.y + 4
        ) {
          coin.collected = true;
          playCoinSound(soundEnabledRef.current);
          spawnParticles(coin.x + TILE / 2, coin.y + TILE / 2, '#facc15', 6, 120);
          addFloatingScore(coin.x + TILE / 2, coin.y, '+100');
          onStatsChange((prev) => ({
            ...prev,
            coins: prev.coins + 1,
            score: prev.score + 100,
          }));
        }
      }

      // Mushroom movement & pickup
      for (const mush of sim.mushrooms) {
        if (!mush.active) continue;
        if (mush.emergeRemaining > 0) {
          const rise = Math.min(mush.emergeRemaining, 90 * dt);
          mush.y -= rise;
          mush.emergeRemaining -= rise;
          continue;
        }

        mush.x += mush.vx * dt;
        const mLeft = Math.floor(mush.x / TILE);
        const mRight = Math.floor((mush.x + mush.w - 0.01) / TILE);
        const mTop = Math.floor(mush.y / TILE);
        const mBot = Math.floor((mush.y + mush.h - 0.01) / TILE);
        for (let r = mTop; r <= mBot; r++) {
          for (let c = mLeft; c <= mRight; c++) {
            if (sim.blockMap.has(`${c},${r}`)) {
              if (mush.vx > 0) {
                mush.x = c * TILE - mush.w;
                mush.vx = -Math.abs(mush.vx);
              } else {
                mush.x = (c + 1) * TILE;
                mush.vx = Math.abs(mush.vx);
              }
            }
          }
        }

        mush.vy = Math.min(MAX_FALL_SPEED, mush.vy + GRAVITY * dt);
        mush.y += mush.vy * dt;
        const mBotY = Math.floor((mush.y + mush.h - 0.01) / TILE);
        const mL = Math.floor((mush.x + 2) / TILE);
        const mR = Math.floor((mush.x + mush.w - 2.01) / TILE);
        for (let c = mL; c <= mR; c++) {
          if (sim.blockMap.has(`${c},${mBotY}`)) {
            mush.y = mBotY * TILE - mush.h;
            mush.vy = 0;
            break;
          }
        }

        if (mush.y > VIEW_HEIGHT + 40) {
          mush.active = false;
          continue;
        }

        // Player collects mushroom
        if (
          p.x < mush.x + mush.w &&
          p.x + p.w > mush.x &&
          p.y < mush.y + mush.h &&
          p.y + p.h > mush.y
        ) {
          mush.active = false;
          playPowerUpSound(soundEnabledRef.current);
          if (!p.isSuper) {
            const dy = SUPER_H - p.h;
            p.isSuper = true;
            p.w = SUPER_W;
            p.h = SUPER_H;
            p.y -= dy;
          }
          addFloatingScore(p.x + p.w / 2, p.y - 6, 'SUPER +500');
          onStatsChange((prev) => ({
            ...prev,
            isSuper: true,
            score: prev.score + 500,
          }));
        }
      }

      // Enemy updates & collisions
      for (const enemy of sim.enemies) {
        if (!enemy.alive) {
          if (enemy.squashedTimer > 0) {
            enemy.squashedTimer = Math.max(0, enemy.squashedTimer - dt);
          }
          continue;
        }

        // Only simulate enemies once close to camera
        if (enemy.x > sim.cameraX + VIEW_WIDTH + 110) continue;

        enemy.x += enemy.vx * dt;
        const eLeft = Math.floor(enemy.x / TILE);
        const eRight = Math.floor((enemy.x + enemy.w - 0.01) / TILE);
        const eTop = Math.floor(enemy.y / TILE);
        const eBot = Math.floor((enemy.y + enemy.h - 0.01) / TILE);

        for (let r = eTop; r <= eBot; r++) {
          for (let c = eLeft; c <= eRight; c++) {
            if (sim.blockMap.has(`${c},${r}`)) {
              if (enemy.vx > 0) {
                enemy.x = c * TILE - enemy.w;
                enemy.vx = -Math.abs(enemy.vx);
              } else {
                enemy.x = (c + 1) * TILE;
                enemy.vx = Math.abs(enemy.vx);
              }
            }
          }
        }

        if (enemy.x <= 0) {
          enemy.x = 0;
          enemy.vx = Math.abs(enemy.vx);
        }

        enemy.vy = Math.min(MAX_FALL_SPEED, enemy.vy + GRAVITY * dt);
        enemy.y += enemy.vy * dt;
        const eBotRow = Math.floor((enemy.y + enemy.h - 0.01) / TILE);
        const eL = Math.floor((enemy.x + 2) / TILE);
        const eR = Math.floor((enemy.x + enemy.w - 2.01) / TILE);
        for (let c = eL; c <= eR; c++) {
          if (sim.blockMap.has(`${c},${eBotRow}`)) {
            enemy.y = eBotRow * TILE - enemy.h;
            enemy.vy = 0;
            break;
          }
        }

        if (enemy.y > VIEW_HEIGHT + 40) {
          enemy.alive = false;
          continue;
        }

        // Player vs Enemy collision
        if (
          p.x + 2 < enemy.x + enemy.w &&
          p.x + p.w - 2 > enemy.x &&
          p.y + 2 < enemy.y + enemy.h &&
          p.y + p.h > enemy.y
        ) {
          const isStomp = p.vy > 0 && prevBottom <= enemy.y + enemy.h * 0.6;
          if (isStomp) {
            enemy.alive = false;
            enemy.squashedTimer = 0.4;
            p.vy = -400;
            playStompSound(soundEnabledRef.current);
            const pts = enemy.kind === 'KOOPA' ? 200 : 100;
            addFloatingScore(enemy.x + enemy.w / 2, enemy.y - 4, `+${pts}`);
            onStatsChange((prev) => ({ ...prev, score: prev.score + pts }));
          } else if (p.invulnTimer <= 0) {
            if (p.isSuper) {
              p.isSuper = false;
              const dy = p.h - SMALL_H;
              p.w = SMALL_W;
              p.h = SMALL_H;
              p.y += dy;
              p.invulnTimer = 1.6;
              playHurtSound(soundEnabledRef.current);
              onStatsChange((prev) => ({ ...prev, isSuper: false }));
            } else {
              handlePlayerDeath();
              return;
            }
          }
        }
      }

      // Flagpole finish check
      const poleX = level.flagCol * TILE + TILE / 2;
      if (
        p.x + p.w >= poleX - 6 &&
        p.x <= poleX + 10 &&
        p.y + p.h >= 3.5 * TILE
      ) {
        sim.flagSliding = true;
        p.slidingFlag = true;
        p.x = poleX - p.w + 2;
        p.vx = 0;
        p.vy = 0;

        // Height bonus on flagpole
        const heightRatio = Math.max(0, Math.min(1, (11 * TILE - p.y) / (7.5 * TILE)));
        const bonus = Math.round((200 + heightRatio * 800) / 50) * 50;
        addFloatingScore(poleX, p.y - 10, `+${bonus}`);
        playLevelClearSound(soundEnabledRef.current);
        onStatsChange((prev) => ({ ...prev, score: prev.score + bonus }));
        return;
      }

      // Smooth camera tracking
      const targetCam = Math.max(
        0,
        Math.min(level.cols * TILE - VIEW_WIDTH, p.x - VIEW_WIDTH * 0.36)
      );
      sim.cameraX += (targetCam - sim.cameraX) * Math.min(1, dt * 10);
    };

    const loop = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      stepSimulation(dt);

      const sim = simRef.current;
      const level = LEVELS[worldIndex] ?? LEVELS[0];
      if (sim) {
        renderMarioWorld(ctx, {
          level,
          blocks: sim.blocks,
          coins: sim.coins,
          mushrooms: sim.mushrooms,
          enemies: sim.enemies,
          particles: sim.particles,
          floatingScores: sim.floatingScores,
          player: sim.player,
          outfit: outfitRef.current,
          cameraX: sim.cameraX,
          flagDropY: sim.flagProgress,
          timeSec: sim.timeSec,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [worldIndex, inputRef, onStateChange, onStatsChange, onPlayerDied]);

  const currentLevel = LEVELS[worldIndex] ?? LEVELS[0];

  return (
    <div className="relative w-full max-w-[920px] aspect-[832/448] overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 shadow-2xl select-none">
      <canvas
        ref={canvasRef}
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        aria-label="Super Plumber Run game viewport"
        className="block h-full w-full"
      />

      {screenState === 'TITLE_MENU' && !isWardrobeOpen && !isStagesOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/78 px-4 py-4 text-center backdrop-blur-[2px]">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Super Plumber Run
          </h2>
          <p className="mt-1.5 max-w-md text-xs sm:text-sm text-slate-200">
            Pick an outfit to theme Mario, the sky, and animals across 6 stages.
          </p>
          <div className="mt-3 sm:mt-4 w-full flex justify-center">
            <OutfitSelector
              selectedOutfitId={outfit.id}
              onSelect={onSelectOutfit}
              compact
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartGame}
              className="min-h-[42px] rounded-lg bg-red-600 px-7 py-2 text-sm sm:text-base font-bold text-white shadow-md transition-transform duration-150 hover:bg-red-500 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
            >
              Start Game
            </button>
            <button
              type="button"
              onClick={onOpenStages}
              className="min-h-[42px] rounded-lg border border-slate-600 bg-slate-900/90 px-5 py-2 text-sm sm:text-base font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
            >
              Select Stage
            </button>
          </div>
        </div>
      )}

      {isWardrobeOpen && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/88 px-4 py-4 text-center backdrop-blur-[3px]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Mario Wardrobe
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Changing outfits updates Mario, the sky, and animals in real time.
          </p>
          <div className="mt-3 sm:mt-4 w-full flex justify-center">
            <OutfitSelector
              selectedOutfitId={outfit.id}
              onSelect={onSelectOutfit}
            />
          </div>
          <button
            type="button"
            onClick={onCloseWardrobe}
            className="mt-4 min-h-[42px] rounded-lg bg-amber-400 px-7 py-2 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            {screenState === 'PLAYING' ? 'Back to Game' : 'Done'}
          </button>
        </div>
      )}

      {isStagesOpen && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/88 px-4 py-4 text-center backdrop-blur-[3px]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Select Stage
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Jump straight to any of the 6 stages.
          </p>
          <div className="mt-3 sm:mt-4 w-full flex justify-center">
            <StageSelector
              currentWorldIndex={worldIndex}
              completedStageIds={completedStageIds}
              onSelectStage={onSelectStage}
            />
          </div>
          <button
            type="button"
            onClick={onCloseStages}
            className="mt-4 min-h-[42px] rounded-lg border border-slate-600 bg-slate-900 px-6 py-2 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {screenState === 'PAUSED' && !isWardrobeOpen && !isStagesOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 px-6 text-center backdrop-blur-[2px]">
          <h2 className="font-display text-3xl font-bold text-white">Paused</h2>
          <p className="mt-2 text-sm text-slate-300">
            Stage {currentLevel.id} · {currentLevel.name}
          </p>
          <button
            type="button"
            onClick={() => onStateChange('PLAYING')}
            className="mt-5 min-h-[44px] rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            Resume
          </button>
        </div>
      )}

      {screenState === 'LEVEL_CLEAR' && !isWardrobeOpen && !isStagesOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/78 px-6 text-center backdrop-blur-[2px]">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-400">
            Stage Clear
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-200">
            Stage {currentLevel.id} ({currentLevel.name}) completed!
          </p>
          <button
            type="button"
            onClick={onNextLevel}
            className="mt-5 min-h-[44px] rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-emerald-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer"
          >
            Next Stage
          </button>
        </div>
      )}

      {screenState === 'GAME_OVER' && !isWardrobeOpen && !isStagesOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 px-6 text-center backdrop-blur-[2px]">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-red-400">
            Game Over
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Reached Stage {currentLevel.id} · {currentLevel.name}
          </p>
          <button
            type="button"
            onClick={onRestartGame}
            className="mt-5 min-h-[44px] rounded-lg bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition-transform duration-150 hover:bg-red-500 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}

      {screenState === 'VICTORY' && !isWardrobeOpen && !isStagesOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/82 px-6 text-center backdrop-blur-[2px]">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-amber-400">
            All 6 Stages Cleared
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-200">
            You conquered every castle and saved the Mushroom Kingdom!
          </p>
          <button
            type="button"
            onClick={onRestartGame}
            className="mt-5 min-h-[44px] rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
