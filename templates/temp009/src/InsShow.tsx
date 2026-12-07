import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {InsCard} from './InsCard.tsx';
import {
  BACKGROUND_SRC, CARD_LEFT, cardTop, motionBlur, scrollIndex, visibleRange,
  arrivalFrame, focusCard, INTRO_FRAMES, popScale,
} from './ins.ts';

/** 蓝色背景上的 ins 信息流，片头减速落定后逐张居中回弹。 */
export function InsShow({images}: {images: string[]}) {
  const frame = useCurrentFrame();
  const count = images.length;
  const s = scrollIndex(frame, count);
  const blur = motionBlur(frame, count);
  const introMotion = frame < INTRO_FRAMES ? blur / 5 : 0;
  const [lo, hi] = visibleRange(s, count);
  const centerIndex = Math.round(s);
  const photoIndex = centerIndex - 2 * count;
  const centerScale = photoIndex >= 0 && photoIndex < count
    ? popScale(frame - arrivalFrame(photoIndex, count))
    : 1;

  const cards: number[] = [];
  for (let i = lo; i <= hi; i++) {
    cards.push(i);
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#a9d3f5'}}>
      <Img
        src={staticFile(BACKGROUND_SRC)}
        style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 34%, rgba(28,86,168,0.10) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 55% at 50% ${16 + 5 * Math.sin(frame / 75)}%, rgba(255,255,255,0.20), rgba(255,255,255,0) 70%)`,
        }}
      />
      {cards.map((i) => {
        const {scale, shiftY} = focusCard(i - centerIndex, centerScale);
        const depth = Math.min(1, Math.abs(i - s)) * introMotion;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: CARD_LEFT,
              top: cardTop(i, s),
              opacity: 1 - depth * 0.10,
              transform: `translateY(${shiftY}px) scale(${scale * (1 - depth * 0.06)})`,
              transformOrigin: '50% 50%',
              filter: `blur(${blur.toFixed(2)}px) drop-shadow(0 18px 30px rgba(21,58,116,0.28))`,
            }}
          >
            <InsCard src={images[i % count]} index={i % count} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
