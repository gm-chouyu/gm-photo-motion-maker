import {resolve} from 'node:path';
import {json, readJson, runCli} from '../../../scripts/io.mjs';
import {generateMetadata} from './generate-metadata.mjs';
import {validateCover} from './generate-cover.mjs';
import {loadTemplate} from './registry.mjs';

export async function assembleOutput(input, template, metadata, videoPath, coverPath) {
  const expected = generateMetadata(input, template);
  for (const [field, value] of Object.entries(expected)) {
    if (metadata?.[field] !== value) {
      throw new Error(`Metadata mismatch: ${field}.`);
    }
  }
  const coverFrame = await validateCover(template, input.keyframes, videoPath, coverPath, input);
  return {delivery: {...expected, video: resolve(videoPath), cover: resolve(coverPath)}, coverFrame};
}

await runCli(import.meta.url,
  'node assemble-output.mjs <work-input.json> <metadata.json> <video.mp4> <cover.jpg> [registry.json]', 4, 5,
  async (inputPath, metadataPath, videoPath, coverPath, registryPath) => {
    const input = await readJson(inputPath);
    const template = await loadTemplate(input.templateId, registryPath);
    const {delivery} = await assembleOutput(input, template, await readJson(metadataPath), videoPath, coverPath);
    process.stdout.write(json(delivery));
  });
