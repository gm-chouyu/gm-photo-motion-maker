import {DURATION_IN_FRAMES, FPS, INTRO_END} from './spec.ts';

const ENTRANCE_FRAMES = 16;
const ENTRANCE_DISTANCE = 18;
const FULLSCREEN_START = INTRO_END + FPS;
const OPENING_FRAMES = 18;

export function smoothstep(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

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
  const opacity = smoothstep(progress);
  return {opacity, y: ENTRANCE_DISTANCE * (1 - opacity)};
}

export function getOpeningProgress(frame: number) {
  return Math.min(1, Math.max(0, (frame - FULLSCREEN_START) / OPENING_FRAMES));
}

export function getCardExitProgress(opening: number, delay: number) {
  return smoothstep(Math.min(1, Math.max(0, (opening - delay) / (1 - delay))));
}

export function getFullscreenIndex(frame: number, count: number) {
  if (frame < FULLSCREEN_START || frame >= DURATION_IN_FRAMES) {
    return null;
  }

  const playbackFrame = frame - FULLSCREEN_START;
  const playbackDuration = DURATION_IN_FRAMES - FULLSCREEN_START;
  return Math.floor(playbackFrame * count / playbackDuration);
}
