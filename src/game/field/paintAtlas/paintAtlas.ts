import { frameSize } from '@/game/field/config';
import { surface } from '@/game/field/effects/effects';
import type { Scene } from 'phaser';
import type { Frame } from '@/game/field/paintAtlas/types';
import type { Art, Item } from '@/game/types';

const pageCapacity = 100;

// Keep the expensive filter on one small tile. Each power-of-two page gets
// uploaded once, after painting; WebGL 1 can mipmap it for small props.
export function paintAtlas(scene: Scene, items: Array<Item>, art: Art) {
  const tile = surface(frameSize, frameSize);
  const pages: Array<HTMLCanvasElement> = [];
  const frames: Array<Frame> = [];

  for (let first = 0; first < items.length; first += pageCapacity) {
    const batch = items.slice(first, first + pageCapacity);
    const columns = batch.length > 25 ? 10 : 5;
    const page = surface(columns === 10 ? 2048 : 1024, batch.length > 50 ? 2048 : 1024);

    batch.forEach((item, index) => {
      const x = index % columns * frameSize;
      const y = Math.floor(index / columns) * frameSize;
      tile.clearRect(0, 0, frameSize, frameSize);
      tile.filter = `saturate(${item.saturation}) brightness(${item.brightness})`;
      const image = art.objects.get(item.key);

      if (image === undefined) {
        throw new Error(`Нет изображения предмета ${item.key}`);
      }

      tile.drawImage(image, 0, 0);
      page.drawImage(tile.canvas, x, y);
      frames.push({ page: pages.length, x, y });
    });

    pages.push(page.canvas);
  }

  // TextureManager.create avoids CanvasTexture's extra CPU ImageData mirror.
  const atlas = scene.textures.create('items', pages);

  if (atlas === null) {
    throw new Error('Не удалось создать атлас');
  }

  frames.forEach(({ page, x, y }, i) => atlas.add(String(i), page, x, y, frameSize, frameSize));

  return atlas;
}
