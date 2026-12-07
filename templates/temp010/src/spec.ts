import videoConfig from '../video-config.json';
import {bestPhotoCount, durationInFrames, soundtrack} from './config.ts';

export const COMPOSITION_ID = 'PhotoMotion';
export const {width: WIDTH, height: HEIGHT, fps: FPS} = videoConfig;
export const DURATION_IN_FRAMES = durationInFrames;
export const BEST_PHOTO_COUNT = bestPhotoCount;
export const SOUNDTRACK = soundtrack;

export type PhotoMotionProps = {
  images: string[];
};
