import {copyFile, cp, lstat, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectPhotoFolder, preparePhotos, writePhotoProps} from '../assets/remotion/scripts/photo-input.mjs';
import {isSupportedPhotoCount, MAX_INPUT_IMAGES, MIN_INPUT_IMAGES} from '../assets/remotion/src/select-images.ts';

const fps = 30;
const seed = fileURLToPath(new URL('../assets/remotion/', import.meta.url));
const supportedAudio = new Set(['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac']);
const families = new Map([
  ['grid-to-fullscreen', {component: 'PhotoGrid', extraFrames: 2}],
  ['photo-sequence', {component: 'PhotoSequence', extraFrames: 0}],
]);

async function readVariant(variant, manifestDirectory, outputDirectory, index) {
  if (!variant || typeof variant !== 'object' || Array.isArray(variant)) {
    throw new Error(`variants[${index}] must be an object.`);
  }

  const {id, family, bestPhotoCount, durationSeconds, photoFolder, images, audioFile} = variant;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id) ||
      /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(id)) {
    throw new Error(`variants[${index}].id must be a lowercase, hyphen-separated project name.`);
  }

  const layout = families.get(family);
  if (!layout) {
    throw new Error(`${id}: choose a family (${[...families.keys()].join(', ')}).`);
  }

  if (!isSupportedPhotoCount(bestPhotoCount)) {
    throw new Error(`${id}: confirm bestPhotoCount as an integer from ${MIN_INPUT_IMAGES} to ${MAX_INPUT_IMAGES}.`);
  }
  const durationInFrames = Math.round(durationSeconds * fps);
  if (typeof durationSeconds !== 'number' || !Number.isSafeInteger(durationInFrames) || durationInFrames < 3) {
    throw new Error(`${id}: confirm durationSeconds as a number of seconds (at least 3 frames at 30 FPS).`);
  }
  if (durationInFrames < bestPhotoCount + layout.extraFrames) {
    throw new Error(`${id}: ${family} needs at least ${bestPhotoCount + layout.extraFrames} frames.`);
  }

  const projectDirectory = join(outputDirectory, id);
  try {
    await lstat(projectDirectory);
    throw new Error(`Output already exists: ${projectDirectory}`);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  let photos;
  if (photoFolder !== undefined) {
    if (images !== undefined || typeof photoFolder !== 'string' || !photoFolder.trim()) {
      throw new Error(`${id}: supply a photoFolder path or an images array.`);
    }
    const folder = resolve(manifestDirectory, photoFolder);
    photos = await preparePhotos(await collectPhotoFolder(folder), manifestDirectory);
  } else if (images !== undefined) {
    photos = await preparePhotos(images, manifestDirectory, {allowUrls: true});
  }

  let audio;
  if (audioFile !== undefined) {
    if (typeof audioFile !== 'string' || !audioFile.trim()) {
      throw new Error(`${id}: audioFile must be a non-empty local path.`);
    }
    const source = resolve(manifestDirectory, audioFile);
    const extension = extname(source).toLowerCase();
    if (!supportedAudio.has(extension) || !(await stat(source)).isFile()) {
      throw new Error(`${id}: unsupported sound file ${audioFile}.`);
    }
    audio = {source, filename: `soundtrack${extension}`};
  }

  return {id, family, layout, bestPhotoCount, durationInFrames, projectDirectory, photos, audio};
}

async function createVariant({layout, bestPhotoCount, durationInFrames, projectDirectory, photos, audio}) {
  await mkdir(projectDirectory);
  try {
    await cp(seed, projectDirectory, {recursive: true});
    const soundtrack = audio ? `audio/${audio.filename}` : null;
    if (audio) {
      const audioDirectory = join(projectDirectory, 'public', 'audio');
      await mkdir(audioDirectory, {recursive: true});
      await copyFile(audio.source, join(audioDirectory, audio.filename));
    }
    await writeFile(join(projectDirectory, 'src', 'config.ts'), [
      `export const bestPhotoCount: number = ${bestPhotoCount};`,
      `export const durationInFrames: number = ${durationInFrames};`,
      `export const soundtrack: string | null = ${JSON.stringify(soundtrack)};`,
      '',
    ].join('\n'));
    await writeFile(
      join(projectDirectory, 'src', 'composition.ts'),
      `export { ${layout.component} as Visuals } from './${layout.component}.tsx';\n`,
    );
    if (photos) {
      await writePhotoProps(projectDirectory, photos);
    }
  } catch (error) {
    // Only remove the new project directory reserved by this invocation.
    await rm(projectDirectory, {recursive: true, force: true});
    throw error;
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2) {
    throw new Error('Usage: node create-templates.mjs <manifest.json> <output-directory>');
  }
  const manifest = resolve(args[0]);
  const outputDirectory = resolve(args[1]);
  const contents = (await readFile(manifest, 'utf8')).replace(/^\uFEFF/, '');
  const {variants} = JSON.parse(contents);
  if (!Array.isArray(variants) || variants.length === 0) {
    throw new Error('The manifest must contain a non-empty variants array.');
  }

  const plans = [];
  const ids = new Set();
  for (const [index, variant] of variants.entries()) {
    const plan = await readVariant(variant, dirname(manifest), outputDirectory, index);
    if (ids.has(plan.id)) {
      throw new Error(`Duplicate variant id: ${plan.id}`);
    }
    ids.add(plan.id);
    plans.push(plan);
  }

  await mkdir(outputDirectory, {recursive: true});
  for (const plan of plans) {
    await createVariant(plan);
    console.log(`${plan.projectDirectory} | ${plan.family} | ${plan.bestPhotoCount} photos | ${plan.durationInFrames} frames (${plan.durationInFrames / fps} s)`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
