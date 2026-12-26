import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import process from 'node:process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import sharp from 'sharp';
import { renderSkin } from './skin/skin.js';

const root = resolve(import.meta.dirname, '../..');
const source = resolve(process.env.GHOST_RESOURCES || join(root, '../resources'));
const art = join(root, 'public/art');
const skin = join(root, 'public/skin');
const manifest = join(art, 'manifest.json');
const menu = join(skin, 'menu.webp');
// The Pages checkout ships the compact WebP and MP3 files. Local artists can
// regenerate those same files from the neighboring PNG and WAV sources.
const originals = Boolean(process.env.GHOST_RESOURCES) || existsSync(source);
const folders = ['backgrounds', 'objects', 'ghosts', 'humans', 'music'];
const version = statSync(import.meta.filename).mtimeMs;
let converted = 0;

// The atlas uses 192px cells with 160px of visible ink. Leave room for the shadow.
async function renderObject(file, output) {
  const size = 192;
  const ink = await sharp(file).ensureAlpha().trim({ threshold: 8 })
    .resize(160, 160, { fit: 'contain', background: '#0000' }).png().toBuffer();
  const alpha = await sharp(ink).extractChannel(3).raw().toBuffer();
  const shadow = Buffer.alloc(size * size * 4);

  for (let y = 0; y < 160; y += 1) {
    for (let x = 0; x < 160; x += 1) {
      shadow[4 * ((y + 22) * size + x + 16) + 3] = Math.round(alpha[y * 160 + x] * 0.7);
    }
  }

  await sharp(shadow, { raw: { width: size, height: size, channels: 4 } })
    .blur(4).composite([{ input: ink, left: 16, top: 16 }])
    .webp({ quality: 92, alphaQuality: 100 }).toFile(output);
}

async function convert(folder, input, output) {
  switch (folder) {
    case 'music':
      execFileSync(ffmpeg.path, [
        '-nostdin', '-loglevel', 'error', '-y', '-i', input,
        '-codec:a', 'libmp3lame', '-b:a', '160k', output,
      ], { windowsHide: true });
      break;
    case 'objects':
      await renderObject(input, output);
      break;
    case 'backgrounds':
      await sharp(input).webp({ quality: 89 }).toFile(output);
      break;
    case 'menu':
      await sharp(input).webp({ quality: 92 }).toFile(output);
      break;
    case 'thumbs':
      await sharp(input).resize(320, 218).webp({ quality: 79 }).toFile(output);
      break;
    case 'portraits':
      await sharp(input).resize(184, 216, { fit: 'inside' }).webp({ quality: 79 }).toFile(output);
      break;
    default:
      await sharp(input).trim({ threshold: 8 }).resize(384, 384, { fit: 'inside' }).webp({ quality: 91 }).toFile(output);
  }
}

async function update(folder, input, target) {
  const cached = statSync(target, { throwIfNoEntry: false });
  if (cached?.size && cached.mtimeMs >= Math.max(version, statSync(input).mtimeMs)) {
    return;
  }

  // Never reuse a partially written image after an interrupted build.
  const temp = `${target}.${process.pid}.tmp${extname(target)}`;
  await convert(folder, input, temp);
  renameSync(temp, target);
  converted += 1;
}

async function prepareFolder(folder) {
  const directory = join(originals ? source : art, folder);
  const outputExtension = folder === 'music' ? '.mp3' : '.webp';
  const inputExtension = originals ? (folder === 'music' ? '.wav' : '.png') : outputExtension;
  const files = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === inputExtension)
    .map((entry) => entry.name).sort();
  const ids = files.map((name) => basename(name, extname(name)));
  const thumbnail = folder === 'backgrounds' || folder === 'humans';

  if (!ids.length || ids.some((id) => !id.trim() || id.includes('\\')) ||
    new Set(ids.map((id) => id.toLowerCase())).size !== ids.length) {
    throw new Error(`Expected unique, nonempty filenames in ${directory}`);
  }
  mkdirSync(join(art, folder), { recursive: true });
  if (thumbnail) {
    mkdirSync(join(art, 'thumbs', folder), { recursive: true });
  }

  let cursor = 0;
  async function worker() {
    while (cursor < files.length) {
      const index = cursor;
      cursor += 1;
      const name = ids[index] + outputExtension;
      const target = join(art, folder, name);
      if (originals) {
        await update(folder, join(directory, files[index]), target);
      } else if (!statSync(target).size) {
        throw new Error(`Empty media file ${target}`);
      }

      if (thumbnail) {
        const kind = folder === 'humans' ? 'portraits' : 'thumbs';
        await update(kind, target, join(art, 'thumbs', folder, name));
      }
    }
  }

  await Promise.all(Array.from({ length: 5 }, worker));
  process.stdout.write(`${folder}: ${ids.length}\n`);
  return ids;
}

sharp.concurrency(2);

if (originals) {
  mkdirSync(skin, { recursive: true });
  await update('menu', join(source, 'menu.png'), menu);
} else if (!statSync(menu, { throwIfNoEntry: false })?.size) {
  throw new Error(`Missing media. Provide the original assets in ${source} or set GHOST_RESOURCES.`);
}

const catalogue = {};
for (const folder of folders) {
  catalogue[folder] = await prepareFolder(folder);
}

const temp = `${manifest}.${process.pid}.tmp`;
writeFileSync(temp, JSON.stringify(catalogue));
renameSync(temp, manifest);
process.stdout.write(`Converted: ${converted}\n`);
await renderSkin(skin, join(root, 'node_modules/@fontsource'));
