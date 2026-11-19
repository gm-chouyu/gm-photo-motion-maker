import {copyFile, mkdir, mkdtemp, readdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import {basename, extname, join, resolve} from 'node:path';
import {isSupportedPhotoCount, MAX_INPUT_IMAGES, MIN_INPUT_IMAGES} from '../src/select-images.ts';

const extensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.bmp', '.gif']);

export async function collectPhotoFolder(folder) {
  const entries = await readdir(folder, {withFileTypes: true});
  return entries
    .filter((entry) => entry.isFile() && extensions.has(extname(entry.name).toLowerCase()))
    .map((entry) => join(folder, entry.name))
    .sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
}

export async function preparePhotos(sources, baseDirectory, {allowUrls = false} = {}) {
  if (!Array.isArray(sources) || !isSupportedPhotoCount(sources.length)) {
    throw new Error(`Provide ${MIN_INPUT_IMAGES}–${MAX_INPUT_IMAGES} photos.`);
  }

  return Promise.all(sources.map(async (source) => {
    if (typeof source !== 'string' || !source.trim()) {
      throw new Error('Every photo must be a non-empty path or URL.');
    }
    if (allowUrls && /^https?:\/\//i.test(source)) {
      const url = new URL(source);
      return {url: url.href};
    }

    const path = resolve(baseDirectory, source);
    const extension = extname(path).toLowerCase();
    if (!extensions.has(extension) || !(await stat(path)).isFile()) {
      throw new Error(`Unsupported photo file: ${source}`);
    }
    return {path, extension};
  }));
}

export async function writePhotoProps(projectDirectory, photos) {
  let batchDirectory;
  if (photos.some((photo) => photo.path)) {
    const uploads = join(projectDirectory, 'public', 'uploads');
    await mkdir(uploads, {recursive: true});
    batchDirectory = await mkdtemp(join(uploads, 'batch-'));
  }

  const propsDirectory = join(projectDirectory, 'props');
  try {
    const images = [];
    for (const [index, photo] of photos.entries()) {
      if (photo.url) {
        images.push(photo.url);
        continue;
      }
      const name = `photo-${String(index + 1).padStart(2, '0')}${photo.extension}`;
      await copyFile(photo.path, join(batchDirectory, name));
      images.push(`uploads/${basename(batchDirectory)}/${name}`);
    }

    await mkdir(propsDirectory, {recursive: true});
    const staging = await mkdtemp(join(propsDirectory, '.import-'));
    const temporaryProps = join(staging, 'upload.json');
    try {
      await writeFile(temporaryProps, JSON.stringify({images}, null, 2) + '\n');
      await rename(temporaryProps, join(propsDirectory, 'upload.json'));
    } finally {
      await rm(staging, {recursive: true, force: true});
    }
  } catch (error) {
    if (batchDirectory) {
      await rm(batchDirectory, {recursive: true, force: true});
    }
    throw error;
  }
}
