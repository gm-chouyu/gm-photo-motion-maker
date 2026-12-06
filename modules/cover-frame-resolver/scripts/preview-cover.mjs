import {resolve} from 'node:path';
import {generateCover} from '../../work-metadata-cover/scripts/generate-cover.mjs';
import {json, readJson, runCli} from '../../../scripts/io.mjs';

await runCli(import.meta.url,
  'node preview-cover.mjs <cover-resolver.mjs> <work-input.json> <video.mp4> <cover.jpg>', 4, 4,
  async (resolverPath, inputPath, videoPath, coverPath) => {
    const input = await readJson(inputPath);
    const template = {templateId: input.templateId ?? 'preview', coverMode: 'video_frame',
      coverResolver: resolve(resolverPath)};
    const result = await generateCover(template, input.keyframes, videoPath, coverPath, input);
    process.stdout.write(json(result));
  });
