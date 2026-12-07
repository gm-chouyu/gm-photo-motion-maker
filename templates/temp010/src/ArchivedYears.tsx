import {AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {DURATION_IN_FRAMES, HEIGHT, WIDTH} from './spec.ts';

const INTRO_FRAMES = 90;
const FRAME_ANIMATION_FRAMES = 60;
const REPEAT_WRITING_FRAMES = 45;
const FIRST_CARD_ENTRANCE_FRAMES = 8;
const PHOTO_AREA_FRAMES = DURATION_IN_FRAMES - INTRO_FRAMES;
const PHOTO_WINDOW = {left: 64, top: 138, width: 952, height: 1282};

function getSlotDurations(count: number) {
  const base = Math.floor(PHOTO_AREA_FRAMES / count);
  const remainder = PHOTO_AREA_FRAMES % count;
  return Array.from({length: count}, (_, index) => base + (index < remainder ? 1 : 0));
}

function PhotoCard({image, durationInFrames, first}: {
  image: string;
  durationInFrames: number;
  first: boolean;
}) {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [1, 1.12]);
  const writingFrames = first ? FRAME_ANIMATION_FRAMES : REPEAT_WRITING_FRAMES;
  const entrance = first ? 1 - Easing.out(Easing.cubic)(Math.min(1, frame / FIRST_CARD_ENTRANCE_FRAMES)) : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `perspective(1400px) translateX(${-24 * entrance}px) rotateY(${-24 * entrance}deg) rotateZ(${-3 * entrance}deg) scale(${1 - 0.08 * entrance})`,
        transformOrigin: '50% 50%',
      }}
    >
      <div
        style={{
          ...PHOTO_WINDOW,
          position: 'absolute',
          overflow: 'hidden',
          backgroundColor: 'white',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: (PHOTO_WINDOW.height - PHOTO_WINDOW.width * 16 / 9) / 2,
            width: '100%',
            aspectRatio: '9 / 16',
            transform: `scale(${zoom})`,
          }}
        >
          <Img
            src={image}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        </div>
      </div>
      {frame < writingFrames ? (
        <OffthreadVideo
          src={staticFile('video/frame.webm')}
          transparent
          muted
          playbackRate={FRAME_ANIMATION_FRAMES / writingFrames}
          style={{position: 'absolute', width: WIDTH, height: HEIGHT}}
        />
      ) : (
        <Img
          src={staticFile('images/frame-last.png')}
          style={{position: 'absolute', width: WIDTH, height: HEIGHT}}
        />
      )}
    </AbsoluteFill>
  );
}

export function ArchivedYears({images}: {images: string[]}) {
  const durations = getSlotDurations(images.length);
  let offset = 0;

  return (
    <AbsoluteFill style={{backgroundColor: '#29452d'}}>
      <Img
        src={staticFile('images/background.png')}
        style={{width: WIDTH, height: HEIGHT, objectFit: 'cover'}}
      />
      {images.map((image, index) => {
        const start = offset;
        const durationInFrames = durations[index];
        offset += durationInFrames;
        return (
          <Sequence
            key={`${image}-${index}`}
            from={INTRO_FRAMES + start}
            durationInFrames={durationInFrames}
          >
            <PhotoCard image={image} durationInFrames={durationInFrames} first={index === 0} />
          </Sequence>
        );
      })}
      <Sequence durationInFrames={INTRO_FRAMES}>
        <OffthreadVideo
          src={staticFile('video/intro.mp4')}
          muted
          style={{width: WIDTH, height: HEIGHT}}
        />
      </Sequence>
    </AbsoluteFill>
  );
}
