import videoConfig from '../video-config.json';

export const COMPOSITION_ID = 'PhotoGrid16';
export const {
  width: WIDTH,
  height: HEIGHT,
  fps: FPS,
  durationInFrames: DURATION_IN_FRAMES,
  bestPhotoCount: MAX_GRID_IMAGES,
  soundtrack: SOUNDTRACK,
} = videoConfig;
export const INTRO_END = videoConfig.keyframes['grid-stable'];
export {MIN_INPUT_IMAGES, MAX_INPUT_IMAGES} from './select-images.ts';

export type PhotoGridProps = {
  images: string[];
};
