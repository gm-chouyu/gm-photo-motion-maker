import {dirname, resolve} from 'node:path';
import {validateVideo, validateVideoConfig} from '../assets/remotion/scripts/validate-video.mjs';
import {json, readJson, runCli} from './io.mjs';

export {validateVideo, validateVideoConfig};

await runCli(import.meta.url, 'node scripts/validate-output.mjs <video-config.json> <video.mp4> <input-photo-count>', 3, 3,
  async (configPath, videoPath, inputCount) => {
    const config = await readJson(configPath);
    const report = await validateVideo(config, videoPath, Number(inputCount), dirname(resolve(configPath)));
    process.stdout.write(json(report));
    if (!report.ok) process.exitCode = 1;
  });
