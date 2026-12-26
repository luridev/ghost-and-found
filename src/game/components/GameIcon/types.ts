import type { iconPaths } from '@/game/components/GameIcon/config';

export type GameIconName = keyof typeof iconPaths;
export type GameIconProps = { name: GameIconName };
