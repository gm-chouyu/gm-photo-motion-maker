import {spawn} from 'node:child_process';
import {mkdir, mkdtemp, rename, rm, rmdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {cover} from '../cover/cover.mjs';
import {isSupportedPhotoCount, selectImages} from '../src/select-images.ts';
import {generateCover, validateCoverConfig} from './generate-cover.mjs';
import {json, readJson, runCli} from './io.mjs';
import {validateVideo, validateVideoConfig} from './validate-video.mjs';

const project = dirname(dirname(fileURLToPath(import.meta.url)));

export async function prepareProduction(input, inputDirectory = process.cwd()) {
  const config = await readJson(join(project, 'video-config.json'));
  validateVideoConfig(config);
  validateCoverConfig(cover);
  if (typeof config.templateId !== 'string' || !config.templateId.trim()) {
    throw new Error('Supply templateId in the project video-config.json.');
  }
  if (input.templateId !== undefined && input.templateId !== config.templateId) {
    throw new Error(`Job templateId must match the template project (${config.templateId}).`);
  }
  const photos = input.photos ?? (Array.isArray(input.images) && input.images.map((source) => ({source})));
  if (!Array.isArray(photos) || !isSupportedPhotoCount(photos.length) ||
      photos.some((photo) => typeof photo?.source !== 'string' || !photo.source.trim())) {
    throw new Error('Supply 5–30 ordered photos with a Remotion-compatible source.');
  }
  const selectedPhotoIndices = selectImages(photos.map((_, index) => index), config.bestPhotoCount);
  return {
    videoConfig: config,
    inputPhotoCount: photos.length,
    selectedPhotos: selectedPhotoIndices.map((index) => photos[index]),
    selectedPhotoIndices,
    keyframes: {...input.keyframes, ...config.keyframes},
    browserExecutable: input.browserExecutable && resolve(inputDirectory, input.browserExecutable),
  };
}

async function renderVideo(propsPath, videoPath, browserExecutable) {
  const require = createRequire(join(project, 'package.json'));
  const packagePath = require.resolve('@remotion/cli/package.json');
  const {bin} = await readJson(packagePath);
  const {scripts} = await readJson(join(project, 'package.json'));
  const render = scripts?.render?.match(/^remotion\s+render\s+("[^"]+"|'[^']+'|\S+)\s+("[^"]+"|'[^']+'|[^\s-][^\s]*)/);
  if (!render) throw new Error('Define a Remotion render entry and composition in package.json scripts.render.');
  const [entry, composition] = render.slice(1).map((part) => part.replace(/^['"]|['"]$/g, ''));
  const args = [
    join(dirname(packagePath), bin.remotion), 'render', entry, composition, videoPath,
    '--codec=h264', `--props=${propsPath}`,
  ];
  if (browserExecutable) args.push(`--browser-executable=${browserExecutable}`);
  await new Promise((accept, reject) => {
    const child = spawn(process.execPath, args, {cwd: project, stdio: ['ignore', 2, 2]});
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0) accept();
      else reject(new Error(`Remotion render failed (${signal ?? code}).`));
    });
  });
}

export function generateTemplateCover(prepared, videoPath, outputPath, videoInfo) {
  const {videoConfig, selectedPhotos, keyframes} = prepared;
  return generateCover(cover, {videoConfig, selectedPhotos, keyframes}, videoPath, outputPath, videoInfo);
}

export async function produceTemplate(prepared, outputPath) {
  const {videoConfig, selectedPhotos, selectedPhotoIndices, inputPhotoCount, browserExecutable} = prepared;
  const output = resolve(outputPath);
  await mkdir(dirname(output), {recursive: true});
  // Reserve the destination against other production jobs.
  await mkdir(output);
  const files = ['video.mp4', 'cover.jpg', 'video-check.json'];
  const published = [];
  let stage;
  try {
    stage = await mkdtemp(join(output, '.render-'));
    const propsPath = join(stage, 'props.json');
    const videoPath = join(stage, files[0]);
    await writeFile(propsPath, json({images: selectedPhotos.map(({source}) => source)}));
    await renderVideo(propsPath, videoPath, browserExecutable);
    const report = await validateVideo(videoConfig, videoPath, inputPhotoCount, project, selectedPhotos.length);
    if (!report.ok) throw new Error(report.issues.join('\n'));
    const {coverFrame} = await generateTemplateCover(prepared, videoPath, join(stage, files[1]), report);
    const [video, coverPath, videoCheck] = files.map((file) => join(output, file));
    await writeFile(join(stage, files[2]), json({
      ...report, video, cover: coverPath, coverFrame, selectedPhotoIndices,
    }));
    for (const file of files) {
      const destination = join(output, file);
      await rename(join(stage, file), destination);
      published.push(destination);
    }
    return {video, cover: coverPath, videoCheck, selectedPhotoIndices};
  } catch (error) {
    for (const path of published) await rm(path, {force: true});
    throw error;
  } finally {
    if (stage && dirname(resolve(stage)) === output) await rm(stage, {recursive: true, force: true});
    if (published.length !== files.length) await rmdir(output);
  }
}

await runCli(import.meta.url, 'npm run produce -- <job.json> <new-output-directory>', 2, 2,
  async (inputPath, outputPath) => {
    const prepared = await prepareProduction(await readJson(inputPath), dirname(resolve(inputPath)));
    process.stdout.write(json(await produceTemplate(prepared, outputPath)));
  });
