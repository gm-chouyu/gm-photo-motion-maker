import {bestPhotoCount, durationInFrames, soundtrack} from './config.ts';

export const COMPOSITION_ID = 'GridToFullscreen';
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION_IN_FRAMES = durationInFrames;
export const BEST_PHOTO_COUNT = bestPhotoCount;
export const SOUNDTRACK = soundtrack;

export const FULLSCREEN_START = Math.max(2, Math.min(
  Math.round(DURATION_IN_FRAMES * 4 / 16),
  DURATION_IN_FRAMES - BEST_PHOTO_COUNT,
));
export const INTRO_END = Math.max(1, Math.min(
  Math.round(DURATION_IN_FRAMES * 3 / 16),
  FULLSCREEN_START - 1,
));

export type PhotoGridProps = {
  images: string[];
};
