import { Check, Flag } from 'lucide-react';
import { LEVELS } from '../game/marioLevels';

interface StageSelectorProps {
  currentWorldIndex: number;
  completedStageIds: string[];
  onSelectStage: (index: number) => void;
}

export function StageSelector({
  currentWorldIndex,
  completedStageIds,
  onSelectStage,
}: StageSelectorProps) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-xl"
      role="radiogroup"
      aria-label="Select game stage"
    >
      {LEVELS.map((stage, index) => {
        const isActive = index === currentWorldIndex;
        const isCleared = completedStageIds.includes(stage.id);

        return (
          <button
            key={stage.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelectStage(index)}
            className={`flex flex-col items-start justify-between gap-1 rounded-lg border px-3 py-2.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer ${
              isActive
                ? 'border-amber-400 bg-slate-800/95 text-white shadow-[0_0_0_1px_rgba(251,191,36,0.4)]'
                : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-sky-300">
                Stage {stage.id}
              </span>
              {isCleared ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-label="Cleared" />
              ) : (
                <Flag className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              )}
            </div>
            <span className="text-xs sm:text-sm font-semibold truncate w-full">
              {stage.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
