import {dirname, resolve} from 'node:path';
import {json, readJson, runCli} from './io.mjs';
import {generateTemplateCover, prepareProduction} from './produce.mjs';

await runCli(import.meta.url, 'npm run cover:preview -- <job.json> <video.mp4> <new-cover.jpg>', 3, 3,
  async (inputPath, videoPath, coverPath) => {
    const prepared = await prepareProduction(await readJson(inputPath), dirname(resolve(inputPath)));
    process.stdout.write(json(await generateTemplateCover(prepared, videoPath, coverPath)));
  });
