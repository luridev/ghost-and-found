import { swayMargin } from '@/game/field/effects/effects';
import type { Room } from '@/game/types';

export function clampScroll(room: Room, x: number) {
  return Math.min(room.limit, Math.max(0, x));
}

// Store the visible centre as a fraction of the room across rotations.
export function scrollForCenter(room: Room, center: number) {
  return clampScroll(room, center * room.width - room.visible / 2);
}

export function visibleCenter(room: Room, scroll: number) {
  return (scroll + room.visible / 2) / room.width;
}

export function reveal(room: Room, scroll: number, x: number, radius: number) {
  const offset = x - room.left;
  const margin = Math.min(room.visible / 2, radius + swayMargin(room));

  return clampScroll(room, Math.min(offset - margin, Math.max(scroll, offset + margin - room.visible)));
}
