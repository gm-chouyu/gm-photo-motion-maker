import {Easing} from 'remotion';
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from './spec.ts';
import {getInsTiming} from './timing.ts';

/** 相框素材（已擦除烘焙数字、窗口修正为 1:1、4x 超采样）实测几何。 */
export const FRAME_SRC = 'frames/ins-frame.png';
export const BACKGROUND_SRC = 'bg/background.png';
export const FRAME_PX_W = 1060;
export const FRAME_PX_H = 1365;
export const FRAME_WINDOW_TOP_PX = 165;

export const CARD_W = 620;
export const CARD_H = CARD_W * FRAME_PX_H / FRAME_PX_W;
export const WINDOW_TOP = CARD_W * FRAME_WINDOW_TOP_PX / FRAME_PX_W;
export const WINDOW_SIDE = CARD_W;
export const CARD_GAP = 170;
export const CARD_PITCH = CARD_H + CARD_GAP;
export const CARD_LEFT = (WIDTH - CARD_W) / 2;

const {introFrames, popPeakOffset, popRecoilOffset, popEndOffset} = getInsTiming(FPS);
export const INTRO_FRAMES = introFrames;
export const SHOW_FRAMES = DURATION_IN_FRAMES - INTRO_FRAMES;
const INTRO_LEAD = 0.8;
const introCurve = Easing.bezier(0.20, 0.54, 0.42, 1);

const focusCurve = Easing.bezier(0.36, 0, 0.36, 1);
const CENTER_PEAK_SCALE = 1.62;
const CENTER_RECOIL_SCALE = 0.975;
const NEIGHBOR_MIN_SCALE = 0.54;
const NEIGHBOR_RETREAT = 60;
const easeInOutCubic = (t: number) => (
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
);

/**
 * 滚动位置（卡片下标，浮点）。卡片 i 的顶边 y = 中心 - CARD_H/2 + (i - s) * PITCH，
 * s 增大即内容整体下移：新卡从顶部进入、旧卡从底部退出。
 * 片头用一条贝塞尔曲线连续减速，落定到 2m（第 0 张居中）；主段平分时间，
 * 每个时段先让卡片居中完成一次弹性缩放，再滑向下一张。
 */
export function scrollIndex(frame: number, count: number): number {
  if (frame < INTRO_FRAMES) {
    return count - INTRO_LEAD + (count + INTRO_LEAD) * introCurve(frame / INTRO_FRAMES);
  }
  const slot = SHOW_FRAMES / count;
  const k = Math.floor((frame - INTRO_FRAMES) / slot);
  if (k >= count - 1) {
    return 3 * count - 1;
  }
  const slideFrames = Math.min(Math.round(FPS * 0.63), slot / 3);
  const elapsed = frame - arrivalFrame(k, count);
  const slide = easeInOutCubic(Math.max(0, Math.min(1, (elapsed - (slot - slideFrames)) / slideFrames)));
  return 2 * count + k + slide;
}

/** 每帧位移（像素）驱动的轻微运动模糊，停留时为 0。 */
export function motionBlur(frame: number, count: number): number {
  const a = scrollIndex(Math.max(0, frame - 0.5), count);
  const b = scrollIndex(frame + 0.5, count);
  return Math.min(5, Math.abs(b - a) * CARD_PITCH / 30);
}

export function cardTop(index: number, s: number): number {
  return HEIGHT / 2 - CARD_H / 2 + (index - s) * CARD_PITCH;
}

export function visibleRange(s: number, count: number): [number, number] {
  // Keep the first card below the final photo so its neighbors can both react.
  return [Math.max(0, Math.floor(s) - 3), Math.min(3 * count, Math.ceil(s) + 3)];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 点赞 / 评论 / 转发后的随机四位数，同一张照片全程稳定。 */
export function statsFor(index: number): [number, number, number] {
  const rand = mulberry32(Math.imul(index + 1, 0x9E3779B1) >>> 0);
  return [
    1000 + Math.floor(rand() * 9000),
    1000 + Math.floor(rand() * 9000),
    1000 + Math.floor(rand() * 9000),
  ];
}

/** 数字落位（相对卡片宽高比例，实测自素材v2 footer）。
 * 垂直取三个图标中心的统一水平中心线；拉伸比在分子分母抵消，故直接用原生高度比。 */
export const NUMBER_LEFT = [0.09906, 0.29057, 0.49434];
export const NUMBER_TOP = 0.94423;
export const NUMBER_FONT = CARD_W * 0.04474;
export const NUMBER_COLOR = '#37373d';

export function arrivalFrame(k: number, count: number): number {
  return INTRO_FRAMES + k * SHOW_FRAMES / count;
}

/** 到达中心后放大、轻回弹，再停回原尺寸。 */
export function popScale(elapsed: number): number {
  if (elapsed <= 0 || elapsed >= popEndOffset) {
    return 1;
  }
  if (elapsed <= popPeakOffset) {
    return 1 + (CENTER_PEAK_SCALE - 1) * focusCurve(elapsed / popPeakOffset);
  }
  if (elapsed <= popRecoilOffset) {
    const progress = easeInOutCubic((elapsed - popPeakOffset) / (popRecoilOffset - popPeakOffset));
    return CENTER_PEAK_SCALE + (CENTER_RECOIL_SCALE - CENTER_PEAK_SCALE) * progress;
  }
  const progress = easeInOutCubic((elapsed - popRecoilOffset) / (popEndOffset - popRecoilOffset));
  return CENTER_RECOIL_SCALE + (1 - CENTER_RECOIL_SCALE) * progress;
}

export function focusCard(offset: number, centerScale: number) {
  if (offset === 0) return {scale: centerScale, shiftY: 0};
  if (Math.abs(offset) !== 1) return {scale: 1, shiftY: 0};
  const focus = Math.max(0, (centerScale - 1) / (CENTER_PEAK_SCALE - 1));
  return {
    scale: 1 - (1 - NEIGHBOR_MIN_SCALE) * focus,
    shiftY: Math.sign(offset) * NEIGHBOR_RETREAT * focus,
  };
}
