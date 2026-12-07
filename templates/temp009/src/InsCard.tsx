import {Img, staticFile} from 'remotion';
import {
  CARD_H, CARD_W, FRAME_SRC, NUMBER_COLOR, NUMBER_FONT, NUMBER_LEFT, NUMBER_TOP,
  statsFor, WINDOW_SIDE, WINDOW_TOP,
} from './ins.ts';
import {useSquareCrop} from './use-square-crop.ts';

/** 上传相框 + 1:1 主体裁切照片 + 随机四位数互动数据。 */
export function InsCard({src, index}: {src: string; index: number}) {
  const position = useSquareCrop(src);
  const stats = statsFor(index);

  return (
    <div style={{position: 'relative', width: CARD_W, height: CARD_H}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: WINDOW_TOP,
          width: WINDOW_SIDE,
          height: WINDOW_SIDE,
          overflow: 'hidden',
          backgroundColor: '#dfe7ee',
        }}
      >
        <Img
          src={src}
          style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: position}}
        />
      </div>
      <Img
        src={staticFile(FRAME_SRC)}
        style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
      />
      {stats.map((value, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: `${NUMBER_LEFT[i] * 100}%`,
            top: `${NUMBER_TOP * 100}%`,
            transform: 'translateY(-50%)',
            fontSize: NUMBER_FONT,
            lineHeight: 1,
            color: NUMBER_COLOR,
            fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
            fontWeight: 500,
            letterSpacing: 0.3,
          }}
        >
          {value}
        </span>
      ))}
    </div>
  );
}