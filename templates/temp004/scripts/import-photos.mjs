import {copyFile, mkdir, mkdtemp, readdir, writeFile} from 'node:fs/promises';
import {basename, extname, join} from 'node:path';
import {MAX_INPUT_IMAGES, MIN_INPUT_IMAGES} from '../src/select-images.ts';

const extensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif']);

async function importPhotos(paths) {
  if (paths.length === 0) {
    throw new Error('Usage: npm run input -- <folder> or <image1> <image2> ...');
  }

  const entries = paths.length === 1 ? await readdir(paths[0], {withFileTypes: true}) : null;
  const files = entries
    ? entries.filter((entry) => entry.isFile() && extensions.has(extname(entry.name).toLowerCase()))
      .map((entry) => join(paths[0], entry.name))
      .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}))
    : paths;

  if (files.length < MIN_INPUT_IMAGES || files.length > MAX_INPUT_IMAGES ||
      files.some((file) => !extensions.has(extname(file).toLowerCase()))) {
    throw new Error(`Provide ${MIN_INPUT_IMAGES}–${MAX_INPUT_IMAGES} supported image files. Found ${files.length}.`);
  }

  await mkdir('public/uploads', {recursive: true});
  const directory = await mkdtemp(join('public', 'uploads', 'batch-'));
  const images = await Promise.all(files.map(async (file, index) => {
    const name = `photo-${String(index + 1).padStart(2, '0')}${extname(file).toLowerCase()}`;
    await copyFile(file, join(directory, name));
    return `uploads/${basename(directory)}/${name}`;
  }));
  await mkdir('props', {recursive: true});
  await writeFile('props/upload.json', JSON.stringify({images}, null, 2) + '\n');
  console.log(`Imported ${images.length} images. Use --props=props/upload.json.`);
}

importPhotos(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
