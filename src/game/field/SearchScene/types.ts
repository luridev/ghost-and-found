import type { GameObjects, Geom, Input } from 'phaser';
import type { Gesture } from '@/game/field/Gesture/Gesture';

export type Sprite = GameObjects.Image;
export type Press = { pointer: Input.Pointer; item?: Sprite; gesture: Gesture; x: number; y: number };
export type Placement = { index: number; circle: Geom.Circle };
