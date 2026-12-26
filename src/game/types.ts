import type { categories } from '@/game/config';

export type Effect = 'sway' | 'flashlight' | 'leaves' | 'fog' | 'storm' | 'web';
export type Catalogue = Record<typeof categories[number], Array<string>>;

export type Item = {
  key: string;
  target: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  brightness: number;
  saturation: number;
};

export type Level = {
  index: number;
  seed: number;
  ghost: string;
  human: string;
  background: string;
  request: string;
  thanks: string;
  items: Array<Item>;
  targets: Array<string>;
  auto: Array<Effect>;
};

export type Bounds = Pick<DOMRect, 'width' | 'height' | 'top' | 'left'>;

export type Room = {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: number;
  limit: number;
};

export type View = {
  room: Room;
  width: number;
  height: number;
  dpr: number;
  unit: number;
  placements: Array<{ x: number; y: number; size: number; radius: number }>;
};

export type Art = {
  background: HTMLImageElement;
  objects: Map<string, HTMLImageElement>;
};

export type FieldOptions = {
  fx: ReadonlySet<Effect>;
  reduced: boolean;
  flashes: boolean;
  intensity: number;
};

export type FieldRoom = {
  level: Level;
  art: Art;
  options: FieldOptions;
  ready: () => void;
  collect: (key: string) => boolean;
  label: (key?: string) => void;
};

export type Field = {
  show: (room: FieldRoom) => void;
  pause: (paused: boolean) => void;
  configure: (options: FieldOptions) => void;
  leave: () => void;
  destroy: () => void;
  renderer: 'canvas' | 'webgl';
};

export type Preferences = {
  music: boolean;
  volume: number;
  motion: boolean;
  intensity: number;
  flashes: boolean;
};

export type Progress = {
  saved: number;
  unlocked: ReadonlySet<string>;
};

export type Search = {
  found: ReadonlyArray<string>;
  progress: Progress;
};

export type Screen =
  | 'menu' | 'collection' | 'portrait' | 'settings'
  | 'playing' | 'confirm' | 'victory' | 'loading' | 'error';

export type Action =
  | 'play' | 'settings' | 'collection' | 'back'
  | `human:${number}` | 'defaults' | 'music' | 'effects'
  | 'leave' | 'confirm' | 'home' | 'next' | 'retry';

export type Snapshot = Progress & {
  screen: Screen;
  level?: Level;
  catalog: Catalogue;
  portrait: string;
  found: ReadonlyArray<string>;
  preferences: Preferences;
  motion: boolean;
  rescuing: boolean;
  panel: boolean;
  seed: number;
  renderer: string;
  fx: ReadonlySet<Effect>;
  automatic: boolean;
};

export type Actions = {
  act: (action: Action) => void;
  change: (patch: Partial<Preferences>) => void;
  select: (effects: 'auto' | Array<Effect>) => void;
};
