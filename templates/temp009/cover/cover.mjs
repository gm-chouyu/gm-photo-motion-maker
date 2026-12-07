import {getInsTiming} from '../src/timing.ts';

export const cover = {
  coverMode: 'video_frame',
  resolveCoverFrame({videoConfig}) {
    const {introFrames, popPeakOffset} = getInsTiming(videoConfig.fps);
    return {frame: introFrames + popPeakOffset};
  },
};
