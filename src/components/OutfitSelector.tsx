import { MARIO_OUTFITS, MarioOutfit, OutfitId } from '../game/marioOutfits';

interface OutfitSpritePreviewProps {
  outfit: MarioOutfit;
  size?: number;
}

export function OutfitSpritePreview({ outfit, size = 36 }: OutfitSpritePreviewProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 28"
      aria-hidden="true"
      className="shrink-0"
    >
      {outfit.accessory === 'hardhat' && (
        <rect x="7" y="0" width="10" height="2.5" fill="#fef08a" />
      )}
      {/* Cap & Visor */}
      <rect x="4" y="2" width="14" height="5" rx="1" fill={outfit.cap} />
      <rect x="6" y="5" width="15" height="3" rx="0.5" fill={outfit.visor} />
      <rect x="11" y="3" width="4" height="2.5" fill={outfit.emblem} />

      {/* Face & Mustache */}
      <rect x="5" y="8" width="13" height="6" fill="#fed7aa" />
      <rect x="14" y="9" width="2" height="2.5" fill="#0f172a" />
      <rect x="12" y="12" width="6" height="2" fill="#451a03" />

      {/* Shirt & Overalls */}
      <rect x="4" y="14" width="14" height="6" fill={outfit.shirt} />
      <rect x="5" y="17" width="12" height="7" fill={outfit.overalls} />
      <rect x="7" y="14" width="2.5" height="5" fill={outfit.overalls} />
      <rect x="13" y="14" width="2.5" height="5" fill={outfit.overalls} />
      <rect x="7" y="18" width="2" height="2" fill={outfit.buttons} />
      <rect x="13" y="18" width="2" height="2" fill={outfit.buttons} />

      {outfit.accessory === 'bowtie' && (
        <rect x="9" y="14.5" width="5" height="2.5" fill="#ef4444" />
      )}

      {/* Boots */}
      <rect x="4" y="24" width="6" height="3.5" fill={outfit.boots} />
      <rect x="13" y="24" width="6" height="3.5" fill={outfit.boots} />
    </svg>
  );
}

interface OutfitSelectorProps {
  selectedOutfitId: OutfitId;
  onSelect: (id: OutfitId) => void;
  compact?: boolean;
}

export function OutfitSelector({
  selectedOutfitId,
  onSelect,
  compact = false,
}: OutfitSelectorProps) {
  return (
    <div
      className={
        compact
          ? 'grid grid-cols-3 sm:grid-cols-6 gap-2 w-full max-w-xl'
          : 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-lg'
      }
      role="radiogroup"
      aria-label="Choose Mario outfit"
    >
      {MARIO_OUTFITS.map((outfit) => {
        const isSelected = outfit.id === selectedOutfitId;
        return (
          <button
            key={outfit.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(outfit.id)}
            className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer ${
              isSelected
                ? 'border-amber-400 bg-slate-800/95 text-white shadow-[0_0_0_1px_rgba(251,191,36,0.4)]'
                : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <OutfitSpritePreview outfit={outfit} size={compact ? 28 : 36} />
            <span className="text-xs font-semibold whitespace-nowrap">{outfit.name}</span>
          </button>
        );
      })}
    </div>
  );
}
