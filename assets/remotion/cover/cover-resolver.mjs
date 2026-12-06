import {getGridTiming} from '../src/grid-timing.ts';
import {isSupportedPhotoCount} from '../src/select-images.ts';

export function resolveCoverFrame({video, videoConfig, keyframes}) {
  // Use the original render's recorded cue when it is available.
  if (keyframes && Object.hasOwn(keyframes, 'grid-stable')) {
    return {frame: keyframes['grid-stable']};
  }
  if (!videoConfig) {
    throw new Error('Grid cover requires videoConfig or a grid-stable frame from the original render.');
  }
  const {family, bestPhotoCount, durationInFrames, fps} = videoConfig;
  if (family !== 'grid-to-fullscreen' || !isSupportedPhotoCount(bestPhotoCount) ||
      durationInFrames < bestPhotoCount + 2 || durationInFrames !== video.frameCount || fps !== video.fps) {
    throw new Error('Grid cover requires the grid-to-fullscreen video-config.json used to render this MP4.');
  }
  return {frame: getGridTiming(durationInFrames, bestPhotoCount).introEnd};
}
