import {BEST_PHOTO_COUNT, DURATION_IN_FRAMES} from './spec.ts';

export const FULLSCREEN_START = Math.max(2, Math.min(
  Math.round(DURATION_IN_FRAMES * 4 / 16),
  DURATION_IN_FRAMES - BEST_PHOTO_COUNT,
));
export const INTRO_END = Math.max(1, Math.min(
  Math.round(DURATION_IN_FRAMES * 3 / 16),
  FULLSCREEN_START - 1,
));

const ENTRANCE_FRAMES = Math.max(1, Math.min(
  INTRO_END,
  Math.round(DURATION_IN_FRAMES * 16 / 480),
));
const ENTRANCE_DISTANCE = 18;

export function getEntranceTiming(index: number, count: number) {
  const lastStart = INTRO_END - ENTRANCE_FRAMES;
  return {
    start: Math.round(index * lastStart / (count - 1)),
    duration: ENTRANCE_FRAMES,
  };
}

export function getEntranceMotion(frame: number, index: number, count: number) {
  const {start, duration} = getEntranceTiming(index, count);
  const progress = Math.min(1, Math.max(0, (frame - start) / duration));
  const opacity = progress * progress * (3 - 2 * progress);
  return {opacity, y: ENTRANCE_DISTANCE * (1 - opacity)};
}

export function getFullscreenIndex(frame: number, count: number) {
  if (frame < FULLSCREEN_START || frame >= DURATION_IN_FRAMES) {
    return null;
  }

  const playbackFrame = frame - FULLSCREEN_START;
  const playbackDuration = DURATION_IN_FRAMES - FULLSCREEN_START;
  return Math.floor(playbackFrame * count / playbackDuration);
}
