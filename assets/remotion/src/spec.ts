import {bestPhotoCount, durationInFrames, soundtrack} from './config.ts';

export const COMPOSITION_ID = 'PhotoMotion';
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION_IN_FRAMES = durationInFrames;
export const BEST_PHOTO_COUNT = bestPhotoCount;
export const SOUNDTRACK = soundtrack;

export type PhotoMotionProps = {
  images: string[];
};
