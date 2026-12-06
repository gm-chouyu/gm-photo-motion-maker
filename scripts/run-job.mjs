import {spawn} from 'node:child_process';
import {mkdir, mkdtemp, rename, rm, rmdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {basename, dirname, join, relative, resolve} from 'node:path';
import {isSupportedPhotoCount, selectImages} from '../assets/remotion/src/select-images.ts';
import {json, readJson, runCli} from './io.mjs';
import {validateVideo, validateVideoConfig} from './validate-output.mjs';

async function renderVideo(project, propsPath, videoPath, browserExecutable) {
  const require = createRequire(join(project, 'package.json'));
  const packagePath = require.resolve('@remotion/cli/package.json');
  const {bin} = await readJson(packagePath);
  const args = [
    join(dirname(packagePath), bin.remotion), 'render', 'src/index.tsx', 'PhotoMotion', videoPath,
    '--codec=h264', `--props=${propsPath}`,
  ];
  if (browserExecutable) {
    args.push(`--browser-executable=${browserExecutable}`);
  }
  await new Promise((accept, reject) => {
    const child = spawn(process.execPath, args, {cwd: project, stdio: ['ignore', 2, 2]});
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0) {
        accept();
      } else {
        reject(new Error(`Remotion render failed (${signal ?? code}).`));
      }
    });
  });
}

async function prepareWork(job, jobDirectory, config, selectedPhotos) {
  if (job.generateWorkMetadata === undefined || job.generateWorkMetadata === false) {
    return null;
  }
  if (job.generateWorkMetadata !== true) {
    throw new Error('generateWorkMetadata must be a boolean.');
  }
  const {loadTemplate} = await import('../modules/work-metadata-cover/scripts/registry.mjs');
  const template = await loadTemplate(job.templateId, job.registryPath && resolve(jobDirectory, job.registryPath));
  const keyframes = {...job.keyframes, ...config.keyframes};
  return {template, keyframes, collectionName: job.collectionName, selectedPhotos, videoConfig: config};
}

await runCli(import.meta.url, 'node scripts/run-job.mjs <job.json> <new-output-directory>', 2, 2,
  async (jobPath, outputPath) => {
    const jobDirectory = dirname(resolve(jobPath));
    const job = await readJson(jobPath);
    const project = resolve(jobDirectory, job.project);
    const config = await readJson(join(project, 'video-config.json'));
    validateVideoConfig(config);
    if (job.templateId !== config.templateId) {
      throw new Error(`Job templateId must match the video project's templateId (${config.templateId}).`);
    }
    if (!Array.isArray(job.photos) || !isSupportedPhotoCount(job.photos.length) ||
        job.photos.some((photo) => typeof photo?.source !== 'string' || !photo.source.trim())) {
      throw new Error('Supply 5–30 ordered photos with a Remotion-compatible source.');
    }
    const selectedPhotos = selectImages(job.photos, config.bestPhotoCount);
    const work = await prepareWork(job, jobDirectory, config, selectedPhotos);
    const browser = job.browserExecutable && resolve(jobDirectory, job.browserExecutable);
    const output = resolve(outputPath);
    await mkdir(dirname(output), {recursive: true});
    // Reserve this job's destination so concurrent runs cannot publish over it.
    await mkdir(output);
    let stage;
    let published = false;
    try {
      stage = await mkdtemp(join(output, '.render-'));
      const propsPath = join(stage, 'props.json');
      const videoPath = join(stage, 'video.mp4');
      await writeFile(propsPath, json({images: selectedPhotos.map((photo) => photo.source)}));
      const [rendered, metadata] = await Promise.allSettled([
        renderVideo(project, propsPath, videoPath, browser),
        work && import('../modules/work-metadata-cover/scripts/generate-metadata.mjs')
          .then(({generateMetadata}) => generateMetadata(work, work.template)),
      ]);
      for (const result of [rendered, metadata]) {
        if (result.status === 'rejected') {
          throw result.reason;
        }
      }
      const report = await validateVideo(config, videoPath, job.photos.length, project, selectedPhotos.length);
      if (!report.ok) {
        throw new Error(report.issues.join('\n'));
      }
      report.video = join(output, 'video.mp4');
      const outputs = ['video.mp4', 'video-check.json'];
      if (work) {
        const {generateCover} = await import('../modules/work-metadata-cover/scripts/generate-cover.mjs');
        const {assembleOutput} = await import('../modules/work-metadata-cover/scripts/assemble-output.mjs');
        const coverPath = join(stage, 'cover.jpg');
        await generateCover(work.template, work.keyframes, videoPath, coverPath, work);
        const {delivery, coverFrame} = await assembleOutput(work, work.template, metadata.value, videoPath, coverPath);
        report.coverFrame = coverFrame;
        await writeFile(join(stage, 'work.json'), json({
          ...delivery, video: basename(delivery.video), cover: basename(delivery.cover),
        }));
        outputs.push('cover.jpg', 'work.json');
      }
      await writeFile(join(stage, 'video-check.json'), json(report));
      for (const file of outputs) {
        await rename(join(stage, file), join(output, file));
      }
      published = true;
      process.stdout.write(json({video: report.video, videoCheck: join(output, 'video-check.json'),
        ...(work && {work: join(output, 'work.json')})}));
    } catch (error) {
      for (const file of ['work.json', 'cover.jpg', 'video-check.json', 'video.mp4']) {
        await rm(join(output, file), {force: true});
      }
      throw error;
    } finally {
      if (stage && dirname(resolve(stage)) === output && relative(output, stage).startsWith('.render-')) {
        await rm(stage, {recursive: true, force: true});
      }
      if (!published) {
        await rmdir(output);
      }
    }
  });
