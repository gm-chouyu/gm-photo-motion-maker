import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {collectPhotoFolder, preparePhotos, writePhotoProps} from './photo-input.mjs';

const paths = process.argv.slice(2);
const projectDirectory = process.cwd();

try {
  if (paths.length === 0) {
    throw new Error('Usage: npm run input -- <folder> or <image1> <image2> ...');
  }
  const first = resolve(projectDirectory, paths[0]);
  const sources = paths.length === 1 && (await stat(first)).isDirectory()
    ? await collectPhotoFolder(first)
    : paths;
  const photos = await preparePhotos(sources, projectDirectory);
  await writePhotoProps(projectDirectory, photos);
  console.log(`Imported ${photos.length} photos. Use --props=props/upload.json.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
