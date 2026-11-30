import { useCallback, useEffect, useRef, useState } from 'react';
import { Map as MapIcon, Pause, Play, RotateCcw, Shirt, Volume2, VolumeX } from 'lucide-react';
import { HudStats, MarioCanvas } from './components/MarioCanvas';
import { OutfitSpritePreview } from './components/OutfitSelector';
import { InputState, TouchControls } from './components/TouchControls';
import { GameScreenState, LEVELS } from './game/marioLevels';
import { getOutfitById, OutfitId } from './game/marioOutfits';

const OUTFIT_STORAGE_KEY = 'super_plumber_outfit';
const CLEARED_STAGES_STORAGE_KEY = 'super_plumber_cleared_stages';

function loadSavedOutfit(): OutfitId {
  try {
    const raw = window.localStorage.getItem(OUTFIT_STORAGE_KEY);
    if (raw) {
      return getOutfitById(raw).id;
    }
  } catch {
    // Ignore storage errors
  }
  return 'classic';
}

function loadClearedStages(): string[] {
  try {
    const raw = window.localStorage.getItem(CLEARED_STAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const INITIAL_STATS: HudStats = {
  score: 0,
  coins: 0,
  lives: 3,
  worldIndex: 0,
  isSuper: false,
};

export default function App() {
  const [screenState, setScreenState] = useState<GameScreenState>('TITLE_MENU');
  const [stats, setStats] = useState<HudStats>(INITIAL_STATS);
  const [runNonce, setRunNonce] = useState(0);
  const [respawnNonce, setRespawnNonce] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [outfitId, setOutfitId] = useState<OutfitId>(() => loadSavedOutfit());
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(false);
  const [isStagesOpen, setIsStagesOpen] = useState(false);
  const [completedStageIds, setCompletedStageIds] = useState<string[]>(() => loadClearedStages());

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
  });

  const keysHeldRef = useRef<Set<string>>(new Set());
  const livesRef = useRef<number>(INITIAL_STATS.lives);

  useEffect(() => {
    livesRef.current = stats.lives;
  }, [stats.lives]);

  const handleStatsChange = useCallback((updater: (prev: HudStats) => HudStats) => {
    setStats(updater);
  }, []);

  const handlePlayerDied = useCallback((): boolean => {
    const remaining = livesRef.current - 1;
    if (remaining <= 0) {
      livesRef.current = 0;
      setStats((prev) => ({ ...prev, lives: 0, isSuper: false }));
      setScreenState('GAME_OVER');
      return false;
    }
    livesRef.current = remaining;
    setStats((prev) => ({ ...prev, lives: remaining, isSuper: false }));
    setRespawnNonce((n) => n + 1);
    return true;
  }, []);

  const handleStartGame = useCallback(() => {
    setStats(INITIAL_STATS);
    setRunNonce((n) => n + 1);
    setScreenState('PLAYING');
  }, []);

  const handleRestartGame = useCallback(() => {
    setStats(INITIAL_STATS);
    setRunNonce((n) => n + 1);
    setScreenState('PLAYING');
  }, []);

  const handleNextLevel = useCallback(() => {
    setStats((prev) => ({
      ...prev,
      worldIndex: Math.min(LEVELS.length - 1, prev.worldIndex + 1),
    }));
    setRunNonce((n) => n + 1);
    setScreenState('PLAYING');
  }, []);

  const handleTogglePause = useCallback(() => {
    setScreenState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleSelectOutfit = useCallback((id: OutfitId) => {
    setOutfitId(id);
    try {
      window.localStorage.setItem(OUTFIT_STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleWardrobe = useCallback(() => {
    setIsStagesOpen(false);
    setIsWardrobeOpen((prev) => !prev);
  }, []);

  const handleCloseWardrobe = useCallback(() => {
    setIsWardrobeOpen(false);
  }, []);

  const handleToggleStages = useCallback(() => {
    setIsWardrobeOpen(false);
    setIsStagesOpen((prev) => !prev);
  }, []);

  const handleOpenStages = useCallback(() => {
    setIsWardrobeOpen(false);
    setIsStagesOpen(true);
  }, []);

  const handleCloseStages = useCallback(() => {
    setIsStagesOpen(false);
  }, []);

  const handleSelectStage = useCallback((index: number) => {
    const clampedIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    setStats((prev) => ({
      ...prev,
      worldIndex: clampedIndex,
      lives: prev.lives > 0 ? prev.lives : INITIAL_STATS.lives,
      isSuper: false,
    }));
    setRunNonce((n) => n + 1);
    setIsStagesOpen(false);
    setIsWardrobeOpen(false);
    setScreenState('PLAYING');
  }, []);

  const handleScreenStateChange = useCallback(
    (next: GameScreenState) => {
      if (next === 'LEVEL_CLEAR' || next === 'VICTORY') {
        const clearedId = LEVELS[stats.worldIndex]?.id;
        if (clearedId) {
          setCompletedStageIds((prev) => {
            if (prev.includes(clearedId)) return prev;
            const updated = [...prev, clearedId];
            try {
              window.localStorage.setItem(CLEARED_STAGES_STORAGE_KEY, JSON.stringify(updated));
            } catch {
              // Ignore storage errors
            }
            return updated;
          });
        }
      }
      setScreenState(next);
    },
    [stats.worldIndex]
  );

  useEffect(() => {
    const isLeftKey = (k: string) => k === 'ArrowLeft' || k === 'a' || k === 'A';
    const isRightKey = (k: string) => k === 'ArrowRight' || k === 'd' || k === 'D';
    const isJumpKey = (k: string) =>
      k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ';

    const syncKeys = () => {
      const held = keysHeldRef.current;
      inputRef.current.left = held.has('ArrowLeft') || held.has('a') || held.has('A');
      inputRef.current.right = held.has('ArrowRight') || held.has('d') || held.has('D');
      inputRef.current.jumpHeld =
        held.has('ArrowUp') || held.has('w') || held.has('W') || held.has(' ');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (isLeftKey(key) || isRightKey(key) || isJumpKey(key)) {
        e.preventDefault();
        if (isJumpKey(key) && !keysHeldRef.current.has(key)) {
          inputRef.current.jumpPressed = true;
        }
        keysHeldRef.current.add(key);
        syncKeys();
        return;
      }

      if (key === 'p' || key === 'P') {
        handleTogglePause();
      } else if (key === 'Escape') {
        if (isWardrobeOpen) {
          setIsWardrobeOpen(false);
        } else if (isStagesOpen) {
          setIsStagesOpen(false);
        } else {
          handleTogglePause();
        }
      } else if (key === 'Enter') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON') return;
        if (screenState === 'TITLE_MENU') {
          handleStartGame();
        } else if (screenState === 'LEVEL_CLEAR') {
          handleNextLevel();
        } else if (screenState === 'GAME_OVER' || screenState === 'VICTORY') {
          handleRestartGame();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key);
      syncKeys();
    };

    const onBlur = () => {
      keysHeldRef.current.clear();
      syncKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleNextLevel, handleRestartGame, handleStartGame, handleTogglePause, isStagesOpen, isWardrobeOpen, screenState]);

  const currentLevel = LEVELS[stats.worldIndex] ?? LEVELS[0];
  const currentOutfit = getOutfitById(outfitId);

  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#0b1020] px-4 py-3 text-slate-100">
      <div className="flex w-full max-w-[920px] flex-col items-center gap-3">
        {/* Tidy Unobtrusive Game HUD */}
        <header className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-800 pb-3">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Super Plumber Run
            </h1>

            <div className="flex items-baseline gap-3 sm:gap-4 font-mono text-xs sm:text-sm tabular-nums text-slate-300">
              <span className="whitespace-nowrap">
                Score{' '}
                <strong className="font-bold text-white">
                  {String(stats.score).padStart(5, '0')}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="whitespace-nowrap">
                Coins{' '}
                <strong className="font-bold text-amber-400">
                  ×{String(stats.coins).padStart(2, '0')}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="whitespace-nowrap">
                Stage <strong className="font-bold text-sky-300">{currentLevel.id}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="whitespace-nowrap">
                Lives{' '}
                <strong className="font-bold text-red-400">
                  ♥ ×{stats.lives}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleStages}
              aria-expanded={isStagesOpen}
              aria-label="Open stage selector"
              className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer ${
                isStagesOpen
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
              }`}
            >
              <MapIcon className="h-4 w-4 text-sky-300" />
              <span className="hidden sm:inline">Stages</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWardrobe}
              aria-expanded={isWardrobeOpen}
              aria-label="Open Mario wardrobe"
              className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer ${
                isWardrobeOpen
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
              }`}
            >
              <OutfitSpritePreview outfit={currentOutfit} size={18} />
              <span className="hidden sm:inline">{currentOutfit.name}</span>
              <Shirt className="h-3.5 w-3.5 sm:hidden" />
            </button>

            {(screenState === 'PLAYING' || screenState === 'PAUSED') && (
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={screenState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {screenState === 'PAUSED' ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleRestartGame}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              title={soundEnabled ? 'Sound On' : 'Sound Off'}
              className="flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors duration-150 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 shrink-0 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Primary Game Canvas */}
        <MarioCanvas
          screenState={screenState}
          worldIndex={stats.worldIndex}
          runNonce={runNonce}
          respawnNonce={respawnNonce}
          soundEnabled={soundEnabled}
          outfit={currentOutfit}
          isWardrobeOpen={isWardrobeOpen}
          isStagesOpen={isStagesOpen}
          completedStageIds={completedStageIds}
          inputRef={inputRef}
          onStatsChange={handleStatsChange}
          onStateChange={handleScreenStateChange}
          onPlayerDied={handlePlayerDied}
          onSelectOutfit={handleSelectOutfit}
          onCloseWardrobe={handleCloseWardrobe}
          onSelectStage={handleSelectStage}
          onOpenStages={handleOpenStages}
          onCloseStages={handleCloseStages}
          onStartGame={handleStartGame}
          onNextLevel={handleNextLevel}
          onRestartGame={handleRestartGame}
        />

        {/* Mobile Touch Controls */}
        <TouchControls inputRef={inputRef} />

        {/* Desktop Controls Hint */}
        <p className="hidden md:block text-xs text-slate-400">
          Move with Arrow Keys or A / D · Jump with Space, Up Arrow, or W · Pause with P
        </p>
      </div>
    </main>
  );
}
