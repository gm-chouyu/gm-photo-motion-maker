import {useCurrentFrame} from 'remotion';
import {FullscreenPhoto} from './FullscreenPhoto.tsx';
import {DURATION_IN_FRAMES, type PhotoMotionProps} from './spec.ts';

export function PhotoSequence({images}: PhotoMotionProps) {
  const frame = useCurrentFrame();
  const index = Math.floor(frame * images.length / DURATION_IN_FRAMES);
  return <FullscreenPhoto key={index} source={images[index]} />;
}
