import {readFile, writeFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {extractJpeg, inspectJpeg, inspectVideo} from './media.mjs';

export function validateCoverConfig(cover) {
  const {coverMode, coverAsset, coverSelector, resolveCoverFrame} = cover ?? {};
  const selector = coverSelector && Object.keys(coverSelector).length === 1 &&
    ((Number.isSafeInteger(coverSelector.frame) && coverSelector.frame >= 0) ||
      (typeof coverSelector.keyframe === 'string' && coverSelector.keyframe.trim()));
  const fixed = coverMode === 'fixed' && coverAsset instanceof URL && coverAsset.protocol === 'file:' &&
    coverSelector === undefined && resolveCoverFrame === undefined;
  const extracted = coverMode === 'video_frame' && coverAsset === undefined &&
    (resolveCoverFrame === undefined ? selector : typeof resolveCoverFrame === 'function' && coverSelector === undefined);
  if (!fixed && !extracted) {
    throw new Error('cover/cover.mjs must define one fixed JPEG, a frame selector, or a frame resolver.');
  }
}

async function frameIndex(cover, context, video) {
  const {coverSelector, resolveCoverFrame} = cover;
  const {frame, keyframe} = coverSelector ?? {};
  const index = resolveCoverFrame
    ? (await resolveCoverFrame({...context, video}))?.frame
    : frame ?? (context.keyframes && Object.hasOwn(context.keyframes, keyframe) ? context.keyframes[keyframe] : undefined);
  if (!Number.isSafeInteger(index) || index < 0 || index >= video.frameCount) {
    throw new Error(`Cover ${keyframe ?? 'selector'} must resolve to a zero-based frame in 0–${video.frameCount - 1}.`);
  }
  return index;
}

export async function generateCover(cover, context, videoPath, outputPath, videoInfo) {
  validateCoverConfig(cover);
  if (extname(outputPath).toLowerCase() !== '.jpg') {
    throw new Error('The delivered cover must use the .jpg extension.');
  }
  const video = videoInfo ?? await inspectVideo(videoPath);
  let frame = null;
  let bytes;
  if (cover.coverMode === 'fixed') {
    const asset = fileURLToPath(cover.coverAsset);
    await inspectJpeg(asset, video);
    bytes = await readFile(asset);
  } else {
    frame = await frameIndex(cover, context, video);
    bytes = await extractJpeg(videoPath, frame);
  }
  await writeFile(outputPath, bytes, {flag: 'wx'});
  await inspectJpeg(outputPath, video);
  return {cover: resolve(outputPath), coverFrame: frame};
}
