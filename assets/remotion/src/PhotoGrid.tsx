import {AbsoluteFill, Img, useCurrentFrame} from 'remotion';
import {getEntranceMotion, getFullscreenIndex} from './animation.ts';
import {FullscreenPhoto} from './FullscreenPhoto.tsx';
import {getGridLayout} from './layout.ts';
import type {PhotoMotionProps} from './spec.ts';

const RADIUS = 26;

export function PhotoGrid({images}: PhotoMotionProps) {
  const frame = useCurrentFrame();
  const fullscreenIndex = getFullscreenIndex(frame, images.length);
  if (fullscreenIndex !== null) {
    return <FullscreenPhoto key={fullscreenIndex} source={images[fullscreenIndex]} />;
  }

  const layout = getGridLayout(images.length);
  return (
    <AbsoluteFill style={{backgroundColor: '#fff', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        left: layout.x,
        top: layout.y,
        width: layout.width,
        height: layout.height,
      }}>
        {images.map((source, index) => {
          const cell = layout.cells[index];
          const {opacity, y} = getEntranceMotion(frame, index, images.length);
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
