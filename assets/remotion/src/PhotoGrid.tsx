import {AbsoluteFill, Html5Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import {getEntranceMotion, getFullscreenIndex} from './animation.ts';
import {getGridLayout} from './layout.ts';
import {selectImages} from './select-images.ts';
import {SOUNDTRACK, type PhotoGridProps} from './spec.ts';

const RADIUS = 26;

function resolveImage(source: string) {
  return /^(?:https?:\/\/|data:image\/|blob:)/i.test(source) ? source : staticFile(source);
}

export function PhotoGrid(props: PhotoGridProps) {
  return (
    <>
      {SOUNDTRACK && <Html5Audio src={staticFile(SOUNDTRACK)} />}
      <PhotoGridVisuals {...props} />
    </>
  );
}

function PhotoGridVisuals({images}: PhotoGridProps) {
  const frame = useCurrentFrame();
  if (!Array.isArray(images) || images.length === 0 ||
      images.some((source) => typeof source !== 'string' || !source.trim())) {
    throw new Error('Provide at least one image URL or public/ path in images.');
  }

  const selected = selectImages(images).map(resolveImage);
  const fullscreenIndex = getFullscreenIndex(frame, selected.length);
  if (fullscreenIndex !== null) {
    const source = selected[fullscreenIndex];
    return (
      <AbsoluteFill key={fullscreenIndex} style={{backgroundColor: '#fff', overflow: 'hidden'}}>
        <Img
          src={source}
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            transform: 'scale(1.14)',
            filter: 'blur(42px)',
            opacity: 0.65,
          }}
        />
        <Img
          src={source}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%',
            objectFit: 'contain', objectPosition: 'center',
          }}
        />
      </AbsoluteFill>
    );
  }

  const layout = getGridLayout(selected.length);
  return (
    <AbsoluteFill style={{backgroundColor: '#fff', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        left: layout.x,
        top: layout.y,
        width: layout.width,
        height: layout.height,
      }}>
        {selected.map((source, index) => {
          const cell = layout.cells[index];
          const {opacity, y} = getEntranceMotion(frame, index, selected.length);
          return (
            <div key={index} style={{
              position: 'absolute',
              left: cell.x,
              top: cell.y,
              width: layout.cellWidth,
              height: layout.cellHeight,
              borderRadius: RADIUS,
              overflow: 'hidden',
              opacity,
              transform: `translateY(${y}px)`,
              boxShadow: '0 6px 18px rgba(33,23,17,0.12)',
            }}>
              <Img
                src={source}
                style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover'}}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
