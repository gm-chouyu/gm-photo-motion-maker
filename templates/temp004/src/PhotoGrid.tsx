import {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Html5Audio, Img, interpolate, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
import {getCardExitProgress, getEntranceMotion, getFullscreenIndex, getOpeningProgress, smoothstep} from './animation.ts';
import {FullscreenBackdrop, FullscreenPhoto} from './FullscreenPhoto.tsx';
import {getGridLayout} from './layout.ts';
import {isSupportedPhotoCount, selectImages} from './select-images.ts';
import {HEIGHT, MAX_GRID_IMAGES, MIN_INPUT_IMAGES, MAX_INPUT_IMAGES, SOUNDTRACK, WIDTH, type PhotoGridProps} from './spec.ts';

const RADIUS = 26;

function resolveImage(source: string) {
  return /^(?:https?:\/\/|data:image\/|blob:)/i.test(source) ? source : staticFile(source);
}

function usePhotoAspectRatio(source: string) {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [loaded, setLoaded] = useState<{source: string; ratio: number}>();
  const pending = useRef<number | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender('Reading the opening photo dimensions');
    pending.current = handle;
    const image = new Image();
    image.onload = () => setLoaded({source, ratio: image.naturalWidth / image.naturalHeight});
    image.onerror = () => cancelRender(new Error('Could not read the first photo for the grid transition.'));
    image.src = source;
    return () => {
      image.onload = null;
      image.onerror = null;
      if (pending.current === handle) {
        continueRender(handle);
        pending.current = null;
      }
    };
  }, [source, delayRender, continueRender, cancelRender]);

  useLayoutEffect(() => {
    if (loaded?.source === source && pending.current !== null) {
      continueRender(pending.current);
      pending.current = null;
    }
  }, [source, loaded, continueRender]);

  return loaded?.source === source ? loaded.ratio : null;
}

export function PhotoGrid(props: PhotoGridProps) {
  return (
    <>
      <Html5Audio src={staticFile(SOUNDTRACK)} />
      <PhotoGridVisuals {...props} />
    </>
  );
}

function PhotoGridVisuals({images}: PhotoGridProps) {
  const frame = useCurrentFrame();
  if (!Array.isArray(images) || !isSupportedPhotoCount(images.length) ||
      images.some((source) => typeof source !== 'string' || !source.trim())) {
    throw new Error(`PhotoGrid16 expects an images array containing ${MIN_INPUT_IMAGES} to ${MAX_INPUT_IMAGES} image URLs or public/ paths.`);
  }

  const selected = selectImages(images, MAX_GRID_IMAGES).map(resolveImage);
  const firstPhotoRatio = usePhotoAspectRatio(selected[0]);
  const fullscreenIndex = getFullscreenIndex(frame, selected.length);
  const opening = getOpeningProgress(frame);
  if (fullscreenIndex !== null && (fullscreenIndex !== 0 || opening === 1)) {
    return <FullscreenPhoto key={fullscreenIndex} source={selected[fullscreenIndex]} />;
  }

  const layout = getGridLayout(selected.length);
  const firstCell = layout.cells[0];
  const expansion = smoothstep(opening);
  const firstPhotoHeight = firstPhotoRatio === null ? null : interpolate(expansion, [0, 1], [
    Math.max(layout.cellHeight, layout.cellWidth / firstPhotoRatio),
    Math.min(HEIGHT, WIDTH / firstPhotoRatio),
  ]);
  return (
    <AbsoluteFill style={{backgroundColor: '#fff', overflow: 'hidden'}}>
      {opening > 0 && (
        <AbsoluteFill style={{opacity: expansion}}>
          <FullscreenBackdrop source={selected[0]} />
        </AbsoluteFill>
      )}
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
          const delay = 0.09 + 0.1 * Math.hypot((cell.x - firstCell.x) / layout.width, (cell.y - firstCell.y) / layout.height);
          const retreat = getCardExitProgress(opening, delay);
          return (
            <div key={index} style={{
              position: 'absolute',
              left: cell.x,
              top: cell.y,
              width: layout.cellWidth,
              height: layout.cellHeight,
              borderRadius: RADIUS,
              overflow: 'hidden',
              opacity: index === 0 && opening > 0 ? 0 : opacity * (1 - retreat ** 1.4),
              transform: `translateY(${y}px) scale(${1 - 0.22 * retreat})`,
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
      {opening > 0 && (
        <div style={{
          position: 'absolute',
          left: interpolate(expansion, [0, 1], [layout.x + firstCell.x, 0]),
          top: interpolate(expansion, [0, 1], [layout.y + firstCell.y, 0]),
          width: interpolate(expansion, [0, 1], [layout.cellWidth, WIDTH]),
          height: interpolate(expansion, [0, 1], [layout.cellHeight, HEIGHT]),
          borderRadius: RADIUS * (1 - expansion),
          boxShadow: `0 6px 18px rgba(33,23,17,${0.12 * (1 - expansion)})`,
          overflow: 'hidden',
        }}>
          <Img src={selected[0]} style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: firstPhotoHeight === null || firstPhotoRatio === null ? '100%' : firstPhotoHeight * firstPhotoRatio,
            height: firstPhotoHeight ?? '100%',
            objectFit: 'cover',
            transform: 'translate(-50%, -50%)',
          }} />
        </div>
      )}
    </AbsoluteFill>
  );
}
