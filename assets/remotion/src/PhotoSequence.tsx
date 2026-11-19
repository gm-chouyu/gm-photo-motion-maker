import {useCurrentFrame} from 'remotion';
import {FullscreenPhoto} from './FullscreenPhoto.tsx';
import {DURATION_IN_FRAMES, type PhotoMotionProps} from './spec.ts';

export function PhotoSequence({images}: PhotoMotionProps) {
  const frame = useCurrentFrame();
  const framesPerPhoto = Math.floor(DURATION_IN_FRAMES / images.length);
  const remainder = DURATION_IN_FRAMES % images.length;
  const longSlotEnd = (framesPerPhoto + 1) * remainder;
  const index = frame < longSlotEnd
    ? Math.floor(frame / (framesPerPhoto + 1))
    : remainder + Math.floor((frame - longSlotEnd) / framesPerPhoto);
  return <FullscreenPhoto key={index} source={images[index]} />;
}
