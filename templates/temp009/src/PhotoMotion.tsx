import {Audio, staticFile} from 'remotion';
import {InsShow} from './InsShow.tsx';
import {isSupportedPhotoCount, MAX_INPUT_IMAGES, MIN_INPUT_IMAGES, selectImages} from './select-images.ts';
import {BEST_PHOTO_COUNT, SOUNDTRACK, type PhotoMotionProps} from './spec.ts';

function resolveImage(source: string) {
  return /^(?:https?:\/\/|data:image\/|blob:)/i.test(source) ? source : staticFile(source);
}

export function PhotoMotion({images}: PhotoMotionProps) {
  if (!Array.isArray(images) || !isSupportedPhotoCount(images.length) ||
      images.some((source) => typeof source !== 'string' || !source.trim())) {
    throw new Error(`Provide ${MIN_INPUT_IMAGES}–${MAX_INPUT_IMAGES} image URLs or public/ paths in images.`);
  }

  const selected = selectImages(images, BEST_PHOTO_COUNT).map(resolveImage);
  return (
    <>
      {SOUNDTRACK && <Audio src={staticFile(SOUNDTRACK)} />}
      <InsShow images={selected} />
    </>
  );
}