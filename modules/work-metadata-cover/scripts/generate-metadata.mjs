import {json, readJson, runCli} from '../../../scripts/io.mjs';
import {isText, loadTemplate} from './registry.mjs';

function captureMonth(capturedAt, index) {
  const match = typeof capturedAt === 'string' && capturedAt.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/,
  );
  const date = match && `${match[1]}-${match[2]}-${match[3]}`;
  const utc = date && new Date(`${date}T00:00:00Z`);
  if (!utc || match[1] === '0000' || !Number.isFinite(utc.valueOf()) || !utc.toISOString().startsWith(date)) {
    throw new Error(`Selected photo ${index + 1} needs a valid capturedAt date.`);
  }
  return {year: match[1], month: match[2]};
}

export function generateMetadata({collectionName, selectedPhotos}, template) {
  if (!Array.isArray(selectedPhotos) || selectedPhotos.length === 0) {
    throw new Error('Supply selectedPhotos from the actual render selection.');
  }
  const dates = selectedPhotos.map((photo, index) => captureMonth(photo?.capturedAt, index));
  const {year, month} = dates[0];
  let subtitle = '那些年';
  if (dates.every((date) => date.year === year)) {
    subtitle = dates.every((date) => date.month === month) ? `${year}年${month}月` : `${year}年`;
  }
  const {templateId, templateName, titleMode} = template;
  const mainTitle = titleMode === 'dynamic' && isText(collectionName) ? collectionName : templateName;
  return {templateId, templateName, mainTitle, subtitle};
}

await runCli(import.meta.url, 'node generate-metadata.mjs <work-input.json> [registry.json]', 1, 2,
  async (inputPath, registryPath) => {
    const input = await readJson(inputPath);
    const template = await loadTemplate(input.templateId, registryPath);
    process.stdout.write(json(generateMetadata(input, template)));
  });
