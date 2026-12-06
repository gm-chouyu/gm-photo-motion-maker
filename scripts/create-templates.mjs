import {copyFile, lstat, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isSupportedPhotoCount, MAX_INPUT_IMAGES, MIN_INPUT_IMAGES} from '../assets/remotion/src/select-images.ts';
import {getVideoFormat, FPS} from '../assets/remotion/src/video-format.ts';
import {getGridTiming} from '../assets/remotion/src/grid-timing.ts';

const seed = fileURLToPath(new URL('../assets/remotion/', import.meta.url));
const readmeTemplate = new URL('../assets/project-readme.md', import.meta.url);
const supportedAudio = new Set(['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac']);
const sharedFiles = [
  '.gitignore', 'package.json', 'package-lock.json', 'remotion.config.ts', 'tsconfig.json',
  'scripts/import-photos.mjs', 'scripts/photo-input.mjs',
  'src/index.tsx', 'src/spec.ts', 'src/video-format.ts', 'src/select-images.ts', 'src/PhotoMotion.tsx', 'src/FullscreenPhoto.tsx',
];
const families = new Map([
  ['grid-to-fullscreen', {
    component: 'PhotoGrid',
    extraFrames: 2,
    files: ['src/PhotoGrid.tsx', 'src/animation.ts', 'src/grid-timing.ts', 'src/layout.ts'],
  }],
  ['photo-sequence', {
    component: 'PhotoSequence',
    extraFrames: 0,
    files: ['src/PhotoSequence.tsx'],
  }],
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
  const templateId = variant.templateId ?? id;
  if (typeof templateId !== 'string' || !templateId.trim()) {
    throw new Error(`${id}: templateId must be a non-empty string.`);
  }
  const format = getVideoFormat(variant.ratio === undefined ? '9:16' : variant.ratio);
  if ((variant.width !== undefined || variant.height !== undefined) &&
      (variant.width !== format.width || variant.height !== format.height)) {
    throw new Error(`${id}: ${format.ratio} requires ${format.width} × ${format.height}.`);
  }
  const durationInFrames = Math.round(durationSeconds * FPS);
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

  if (photoFolder !== undefined || images !== undefined) {
    throw new Error(`${id}: the handoff project takes photos at runtime. Use npm run input in a separate preview copy.`);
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

  return {id, templateId, family, layout, format, bestPhotoCount, durationInFrames, projectDirectory, audio};
}

async function createVariant({id, templateId, family, layout, format, bestPhotoCount, durationInFrames, projectDirectory, audio}) {
  await mkdir(projectDirectory);
  try {
    for (const directory of ['src', 'scripts']) {
      await mkdir(join(projectDirectory, directory));
    }
    for (const file of [...sharedFiles, ...layout.files]) {
      await copyFile(join(seed, file), join(projectDirectory, file));
    }
    const soundtrack = audio ? `audio/${audio.filename}` : null;
    if (audio) {
      const audioDirectory = join(projectDirectory, 'public', 'audio');
      await mkdir(audioDirectory, {recursive: true});
      await copyFile(audio.source, join(audioDirectory, audio.filename));
    }
    const keyframes = family === 'grid-to-fullscreen'
      ? {'grid-stable': getGridTiming(durationInFrames, bestPhotoCount).introEnd}
      : {};
    const videoConfig = {templateId, family, ...format, fps: FPS, bestPhotoCount, durationInFrames, soundtrack, keyframes};
    await writeFile(join(projectDirectory, 'video-config.json'), JSON.stringify(videoConfig, null, 2) + '\n');
    await writeFile(
      join(projectDirectory, 'src', 'composition.ts'),
      `export { ${layout.component} as Visuals } from './${layout.component}.tsx';\n`,
    );
    const readme = (await readFile(readmeTemplate, 'utf8'))
      .replaceAll('{{id}}', id)
      .replace('{{family}}', family)
      .replace('{{templateId}}', () => templateId)
      .replace('{{ratio}}', format.ratio)
      .replace('{{width}}', String(format.width))
      .replace('{{height}}', String(format.height))
      .replace('{{bestPhotoCount}}', String(bestPhotoCount))
      .replace('{{durationInFrames}}', String(durationInFrames))
      .replace('{{durationSeconds}}', String(Number((durationInFrames / FPS).toFixed(3))))
      .replace('{{soundtrack}}', soundtrack ? `正式音轨位于 \`public/${soundtrack}\`，从第 0 帧播放并随成片结束裁切。` : '本款为静音模板。');
    await writeFile(join(projectDirectory, 'README.md'), readme);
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
    console.log(`${plan.projectDirectory} | ${plan.family} | ${plan.format.ratio} | ${plan.bestPhotoCount} photos | ${plan.durationInFrames} frames (${plan.durationInFrames / FPS} s)`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
