import {readFile, writeFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {extractJpeg, inspectJpeg, inspectVideo} from '../../../scripts/media.mjs';
import {json, readJson, runCli} from '../../../scripts/io.mjs';
import {loadTemplate} from './registry.mjs';

function checkedFrame(templateId, label, index, video) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= video.frameCount) {
    throw new Error(`${templateId}: ${label} must resolve to a zero-based frame in 0–${video.frameCount - 1}.`);
  }
  return index;
}

export function coverFrame(template, keyframes, video) {
  const {frame, keyframe} = template.coverSelector;
  const index = frame ?? (keyframes && Object.hasOwn(keyframes, keyframe) ? keyframes[keyframe] : undefined);
  return checkedFrame(template.templateId, keyframe ?? frame, index, video);
}

async function coverPicture(template, keyframes, videoPath, video, {selectedPhotos, videoConfig} = {}) {
  if (template.coverMode === 'fixed') {
    await inspectJpeg(template.coverAsset, video);
    return {bytes: await readFile(template.coverAsset), frame: null};
  }
  let frame;
  if (template.coverResolver) {
    const {resolveCoverFrame} = await import(pathToFileURL(template.coverResolver).href);
    if (typeof resolveCoverFrame !== 'function') {
      throw new Error(`${template.templateId}: cover-resolver.mjs must export resolveCoverFrame.`);
    }
    const result = await resolveCoverFrame({video, selectedPhotos, videoConfig, keyframes});
    frame = checkedFrame(template.templateId, 'cover-resolver.mjs', result?.frame, video);
  } else {
    frame = coverFrame(template, keyframes, video);
  }
  return {bytes: await extractJpeg(videoPath, frame), frame};
}

export async function generateCover(template, keyframes, videoPath, outputPath, context) {
  if (extname(outputPath).toLowerCase() !== '.jpg') {
    throw new Error('The delivered cover must use the .jpg extension.');
  }
  const video = await inspectVideo(videoPath);
  const {bytes, frame} = await coverPicture(template, keyframes, videoPath, video, context);
  await writeFile(outputPath, bytes, {flag: 'wx'});
  return {cover: resolve(outputPath), coverFrame: frame};
}

export async function validateCover(template, keyframes, videoPath, coverPath, context) {
  const video = await inspectVideo(videoPath);
  await inspectJpeg(coverPath, video);
  const {bytes, frame} = await coverPicture(template, keyframes, videoPath, video, context);
  if (!bytes.equals(await readFile(coverPath))) {
    throw new Error(`JPG does not match the configured ${frame === null ? 'fixed cover' : 'video frame ' + frame}.`);
  }
  return frame;
}

await runCli(import.meta.url, 'node generate-cover.mjs <work-input.json> <video.mp4> <cover.jpg> [registry.json]', 3, 4,
  async (inputPath, videoPath, outputPath, registryPath) => {
    const input = await readJson(inputPath);
    const template = await loadTemplate(input.templateId, registryPath);
    process.stdout.write(json(await generateCover(template, input.keyframes, videoPath, outputPath, input)));
  });
