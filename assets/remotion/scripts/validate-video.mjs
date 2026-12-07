import {resolve} from 'node:path';
import {getVideoFormat, FPS} from '../src/video-format.ts';
import {isSupportedPhotoCount, MIN_INPUT_IMAGES, MAX_INPUT_IMAGES} from '../src/select-images.ts';
import {inspectVideo} from './media.mjs';

export function validateVideoConfig(config) {
  const {width, height} = getVideoFormat(config.ratio);
  if (config.width !== width || config.height !== height || config.fps !== FPS ||
      !Number.isSafeInteger(config.durationInFrames) || config.durationInFrames < 1 ||
      !isSupportedPhotoCount(config.bestPhotoCount)) {
    throw new Error('Video configuration has inconsistent canvas, frame rate, duration or photo count.');
  }
}
export async function validateVideo(config, videoPath, inputPhotoCount, projectDirectory, selectedPhotoCount) {
  validateVideoConfig(config);
  if (!isSupportedPhotoCount(inputPhotoCount)) {
    throw new Error(`Specify the actual input photo count (${MIN_INPUT_IMAGES}–${MAX_INPUT_IMAGES}).`);
  }
  const actual = await inspectVideo(videoPath);
  const expected = {
    ratio: config.ratio, width: config.width, height: config.height, fps: FPS,
    frameCount: config.durationInFrames, codec: 'h264',
  };
  const issues = Object.keys(expected).filter((key) => actual[key] !== expected[key])
    .map((key) => `${key}: expected ${expected[key]}, got ${actual[key]}`);
  const expectedDuration = config.durationInFrames / FPS;
  if (Math.abs(actual.durationSeconds - expectedDuration) > 0.001 ||
      !Number.isFinite(actual.containerDurationSeconds) ||
      Math.abs(actual.containerDurationSeconds - expectedDuration) > 1 / FPS) {
    issues.push(`duration: expected ${expectedDuration}s, got ${actual.durationSeconds}s (MP4 ${actual.containerDurationSeconds}s)`);
  }
  return {ok: !issues.length, templateId: config.templateId, video: resolve(videoPath),
    project: resolve(projectDirectory), inputPhotoCount, selectedPhotoCount, ...actual, issues};
}
