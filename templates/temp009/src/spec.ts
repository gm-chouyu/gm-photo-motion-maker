import {bestPhotoCount, durationInFrames, fps, height, soundtrack, width} from './config.ts';

export const COMPOSITION_ID = 'Ins15';
export const WIDTH = width;
export const HEIGHT = height;
export const FPS = fps;
export const DURATION_IN_FRAMES = durationInFrames;
export const BEST_PHOTO_COUNT = bestPhotoCount;
export const SOUNDTRACK = soundtrack;

export type PhotoMotionProps = {
  images: string[];
};
