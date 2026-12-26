import type { Catalogue } from '@/game/types';

export const menuImage = './skin/menu.webp';
export const portraitThumb = (key: string) => `./art/thumbs/humans/${encodeURIComponent(key)}.webp`;

export const url = (group: keyof Catalogue, key: string) =>
  `./art/${group}/${encodeURIComponent(key)}${group === 'music' ? '.mp3' : '.webp'}`;

export async function prepareSkin() {
  const image = new Image();
  image.src = menuImage;

  await Promise.all([
    image.decode(),
    document.fonts.load('700 1em "Playfair Display"', 'Ghost Found'),
    document.fonts.load('400 1em "Berkshire Swash"', '&'),
    document.fonts.load('700 1em Lora', 'Играть'),
    document.fonts.load('800 1em Nunito', 'Коллекция'),
  ]);
}
