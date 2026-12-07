import {Composition, registerRoot} from 'remotion';
import {PhotoGrid} from './PhotoGrid.tsx';
import {COMPOSITION_ID, DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from './spec.ts';

function Root() {
  return (
    <Composition
      id={COMPOSITION_ID}
      component={PhotoGrid}
      width={WIDTH}
      height={HEIGHT}
      fps={FPS}
      durationInFrames={DURATION_IN_FRAMES}
      defaultProps={{images: []}}
    />
  );
}

registerRoot(Root);
