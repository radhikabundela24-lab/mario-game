import { useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
}

interface TouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
}

export function TouchControls({ inputRef }: TouchControlsProps) {
  const activeDirections = useRef<Map<number, 'left' | 'right'>>(new Map());
  const activeJumps = useRef<Set<number>>(new Set());

  const syncDirectionFlags = () => {
    let left = false;
    let right = false;
    for (const dir of activeDirections.current.values()) {
      if (dir === 'left') left = true;
      if (dir === 'right') right = true;
    }
    inputRef.current.left = left;
    inputRef.current.right = right;
  };

  const handleDirectionDown = (dir: 'left' | 'right') => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activeDirections.current.set(e.pointerId, dir);
    syncDirectionFlags();
  };

  const handleDirectionUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    activeDirections.current.delete(e.pointerId);
    syncDirectionFlags();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activeJumps.current.add(e.pointerId);
    inputRef.current.jumpHeld = true;
    inputRef.current.jumpPressed = true;
  };

  const handleJumpUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    activeJumps.current.delete(e.pointerId);
    inputRef.current.jumpHeld = activeJumps.current.size > 0;
  };

  const dirButtonClass =
    'flex h-13 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-100 active:scale-95 active:bg-amber-400 active:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-none select-none cursor-pointer transition-transform duration-75';

  return (
    <div
      className="flex md:hidden w-full items-center justify-between pt-2 select-none"
      role="group"
      aria-label="Touch gameplay controls"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Move Left"
          onPointerDown={handleDirectionDown('left')}
          onPointerUp={handleDirectionUp}
          onPointerCancel={handleDirectionUp}
          className={dirButtonClass}
        >
          <ArrowLeft className="h-6 w-6" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          aria-label="Move Right"
          onPointerDown={handleDirectionDown('right')}
          onPointerUp={handleDirectionUp}
          onPointerCancel={handleDirectionUp}
          className={dirButtonClass}
        >
          <ArrowRight className="h-6 w-6" strokeWidth={2.5} />
        </button>
      </div>

      <button
        type="button"
        aria-label="Jump"
        onPointerDown={handleJumpDown}
        onPointerUp={handleJumpUp}
        onPointerCancel={handleJumpUp}
        className="flex h-13 min-w-[104px] items-center justify-center gap-2 rounded-xl border border-red-400/50 bg-red-600 px-5 text-sm font-bold text-white shadow-sm active:scale-95 active:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 touch-none select-none cursor-pointer transition-transform duration-75"
      >
        <ArrowUp className="h-5 w-5" strokeWidth={2.75} />
        <span>Jump</span>
      </button>
    </div>
  );
}
