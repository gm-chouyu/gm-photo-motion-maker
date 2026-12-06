import videoConfig from '../video-config.json';
import {FPS, getVideoFormat} from './video-format.ts';

const {width, height} = getVideoFormat(videoConfig.ratio);
if (videoConfig.width !== width || videoConfig.height !== height || videoConfig.fps !== FPS) {
  throw new Error(`Invalid canvas or frame rate for ${videoConfig.ratio}: expected ${width} × ${height} at ${FPS} FPS.`);
}

export const COMPOSITION_ID = 'PhotoMotion';
export const WIDTH = width;
export const HEIGHT = height;
export {FPS};
export const DURATION_IN_FRAMES = videoConfig.durationInFrames;
export const BEST_PHOTO_COUNT = videoConfig.bestPhotoCount;
export const SOUNDTRACK = videoConfig.soundtrack;

export type PhotoMotionProps = {
  images: string[];
};
