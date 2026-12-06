import {dirname, resolve} from 'node:path';
import {getVideoFormat, FPS} from '../assets/remotion/src/video-format.ts';
import {isSupportedPhotoCount} from '../assets/remotion/src/select-images.ts';
import {inspectVideo} from './media.mjs';
import {json, readJson, runCli} from './io.mjs';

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
    throw new Error('Specify the actual input photo count (5–30).');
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

await runCli(import.meta.url, 'node scripts/validate-output.mjs <video-config.json> <video.mp4> <input-photo-count>', 3, 3,
  async (configPath, videoPath, inputCount) => {
    const config = await readJson(configPath);
    const report = await validateVideo(config, videoPath, Number(inputCount), dirname(resolve(configPath)));
    process.stdout.write(json(report));
    if (!report.ok) {
      process.exitCode = 1;
    }
  });
