export type OutfitId =
  | 'classic'
  | 'fire'
  | 'luigi'
  | 'builder'
  | 'tuxedo'
  | 'ice';

export interface OutfitWorldTheme {
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  hillHighlight: string;
  isNight: boolean;
}

export interface OutfitEnemyColors {
  goombaCap: string;
  goombaStem: string;
  goombaFeet: string;
  goombaSquashed: string;
  koopaShell: string;
  koopaRim: string;
  koopaHead: string;
  koopaFeet: string;
  koopaSquashed: string;
}

export interface MarioOutfit {
  id: OutfitId;
  name: string;
  cap: string;
  visor: string;
  emblem: string;
  shirt: string;
  overalls: string;
  buttons: string;
  boots: string;
  accessory?: 'bowtie' | 'hardhat' | 'frost';
  worldTheme: OutfitWorldTheme;
  enemyColors: OutfitEnemyColors;
}

export const MARIO_OUTFITS: MarioOutfit[] = [
  {
    id: 'classic',
    name: 'Classic',
    cap: '#ef4444',
    visor: '#dc2626',
    emblem: '#ffffff',
    shirt: '#dc2626',
    overalls: '#2563eb',
    buttons: '#facc15',
    boots: '#78350f',
    worldTheme: {
      skyTop: '#4a85f6',
      skyBottom: '#78b0ff',
      hillColor: '#2ea043',
      hillHighlight: '#3fb950',
      isNight: false,
    },
    enemyColors: {
      goombaCap: '#9a3412',
      goombaStem: '#fde68a',
      goombaFeet: '#451a03',
      goombaSquashed: '#7c2d12',
      koopaShell: '#16a34a',
      koopaRim: '#fef08a',
      koopaHead: '#fde047',
      koopaFeet: '#ca8a04',
      koopaSquashed: '#15803d',
    },
  },
  {
    id: 'fire',
    name: 'Fire Suit',
    cap: '#f8fafc',
    visor: '#e2e8f0',
    emblem: '#ef4444',
    shirt: '#ef4444',
    overalls: '#f8fafc',
    buttons: '#facc15',
    boots: '#78350f',
    worldTheme: {
      skyTop: '#991b1b',
      skyBottom: '#fb923c',
      hillColor: '#7c2d12',
      hillHighlight: '#c2410c',
      isNight: false,
    },
    enemyColors: {
      goombaCap: '#dc2626',
      goombaStem: '#fed7aa',
      goombaFeet: '#450a0a',
      goombaSquashed: '#991b1b',
      koopaShell: '#ea580c',
      koopaRim: '#fef08a',
      koopaHead: '#fdba74',
      koopaFeet: '#9a3412',
      koopaSquashed: '#c2410c',
    },
  },
  {
    id: 'luigi',
    name: 'Emerald',
    cap: '#16a34a',
    visor: '#15803d',
    emblem: '#ffffff',
    shirt: '#16a34a',
    overalls: '#1d4ed8',
    buttons: '#facc15',
    boots: '#713f12',
    worldTheme: {
      skyTop: '#065f46',
      skyBottom: '#34d399',
      hillColor: '#064e3b',
      hillHighlight: '#047857',
      isNight: false,
    },
    enemyColors: {
      goombaCap: '#15803d',
      goombaStem: '#dcfce7',
      goombaFeet: '#052e16',
      goombaSquashed: '#166534',
      koopaShell: '#10b981',
      koopaRim: '#d9f99d',
      koopaHead: '#bef264',
      koopaFeet: '#047857',
      koopaSquashed: '#059669',
    },
  },
  {
    id: 'builder',
    name: 'Builder',
    cap: '#facc15',
    visor: '#eab308',
    emblem: '#0f172a',
    shirt: '#f97316',
    overalls: '#1e3a8a',
    buttons: '#cbd5e1',
    boots: '#451a03',
    accessory: 'hardhat',
    worldTheme: {
      skyTop: '#92400e',
      skyBottom: '#fbbf24',
      hillColor: '#78350f',
      hillHighlight: '#b45309',
      isNight: false,
    },
    enemyColors: {
      goombaCap: '#d97706',
      goombaStem: '#fef3c7',
      goombaFeet: '#451a03',
      goombaSquashed: '#b45309',
      koopaShell: '#eab308',
      koopaRim: '#1e293b',
      koopaHead: '#fde047',
      koopaFeet: '#78350f',
      koopaSquashed: '#ca8a04',
    },
  },
  {
    id: 'tuxedo',
    name: 'Tuxedo',
    cap: '#0f172a',
    visor: '#1e293b',
    emblem: '#e2e8f0',
    shirt: '#f8fafc',
    overalls: '#111827',
    buttons: '#e2e8f0',
    boots: '#020617',
    accessory: 'bowtie',
    worldTheme: {
      skyTop: '#090d16',
      skyBottom: '#1e293b',
      hillColor: '#0f172a',
      hillHighlight: '#334155',
      isNight: true,
    },
    enemyColors: {
      goombaCap: '#1e293b',
      goombaStem: '#f8fafc',
      goombaFeet: '#020617',
      goombaSquashed: '#334155',
      koopaShell: '#334155',
      koopaRim: '#f8fafc',
      koopaHead: '#e2e8f0',
      koopaFeet: '#0f172a',
      koopaSquashed: '#475569',
    },
  },
  {
    id: 'ice',
    name: 'Ice Suit',
    cap: '#06b6d4',
    visor: '#0891b2',
    emblem: '#ecfeff',
    shirt: '#e0f2fe',
    overalls: '#0284c7',
    buttons: '#bae6fd',
    boots: '#1e293b',
    accessory: 'frost',
    worldTheme: {
      skyTop: '#082f49',
      skyBottom: '#0ea5e9',
      hillColor: '#0369a1',
      hillHighlight: '#38bdf8',
      isNight: true,
    },
    enemyColors: {
      goombaCap: '#0284c7',
      goombaStem: '#e0f2fe',
      goombaFeet: '#0c4a6e',
      goombaSquashed: '#0369a1',
      koopaShell: '#06b6d4',
      koopaRim: '#ecfeff',
      koopaHead: '#bae6fd',
      koopaFeet: '#0e7490',
      koopaSquashed: '#0891b2',
    },
  },
];

export function getOutfitById(id: string): MarioOutfit {
  return MARIO_OUTFITS.find((o) => o.id === id) ?? MARIO_OUTFITS[0];
}
