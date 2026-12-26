import type { GameIconName } from '@/game/components/GameIcon/types';
import type { Action } from '@/game/types';

export type GameButtonProps = {
  action: Action;
  icon: GameIconName;
  label: string;
  round?: boolean;
  primary?: boolean;
  disabled?: boolean;
  dialog?: boolean;
  pressed?: boolean;
};
