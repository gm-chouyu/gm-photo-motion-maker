import {getGridTiming} from '../src/grid-timing.ts';
import {isSupportedPhotoCount} from '../src/select-images.ts';

export function resolveCoverFrame({video, videoConfig}) {
  if (!videoConfig) {
    throw new Error('Grid cover requires the video configuration used for this render.');
  }
  const {family, bestPhotoCount, durationInFrames, fps} = videoConfig;
  if (family !== 'grid-to-fullscreen' || !isSupportedPhotoCount(bestPhotoCount) ||
      durationInFrames < bestPhotoCount + 2 || durationInFrames !== video.frameCount || fps !== video.fps) {
    throw new Error('Grid cover requires the grid-to-fullscreen video-config.json used to render this MP4.');
  }
  return {frame: getGridTiming(durationInFrames, bestPhotoCount).introEnd};
}
