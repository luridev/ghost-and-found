import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';

// Vite bundles the local WOFF2 subsets imported by style.css.
export async function renderSkin(out, fonts) {
  for (const name of ['berkshire-swash', 'lora', 'nunito', 'playfair-display']) {
    await copyFile(join(fonts, name, 'LICENSE'), join(out, `${name}-LICENSE.txt`));
  }
}
