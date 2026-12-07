import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

const cache = new Map<string, string>();

/** 梯度能量 + 中心先验，在长边上滑动 1:1 窗口，返回 objectPosition 百分比。 */
function computeCropPosition(image: HTMLImageElement): string {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  if (!naturalWidth || !naturalHeight || naturalWidth === naturalHeight) {
    return '50% 50%';
  }

  const scale = 96 / Math.max(naturalWidth, naturalHeight);
  const width = Math.max(8, Math.round(naturalWidth * scale));
  const height = Math.max(8, Math.round(naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', {willReadFrequently: true});
  if (!context) {
    return '50% 50%';
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const {data} = context.getImageData(0, 0, width, height);

  const luma = new Float64Array(width * height);
  for (let i = 0; i < width * height; i++) {
    luma[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }

  const horizontal = width >= height;
  const side = horizontal ? height : width;
  const long = horizontal ? width : height;
  const lineEnergy = new Float64Array(long);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const gx = x + 1 < width ? Math.abs(luma[i + 1] - luma[i]) : 0;
      const gy = y + 1 < height ? Math.abs(luma[i + width] - luma[i]) : 0;
      lineEnergy[horizontal ? x : y] += gx + gy;
    }
  }

  const prefix = new Float64Array(long + 1);
  for (let i = 0; i < long; i++) {
    prefix[i + 1] = prefix[i] + lineEnergy[i];
  }

  const span = long - side;
  let bestOffset = Math.round(span / 2);
  let bestScore = -1;
  for (let offset = 0; offset <= span; offset++) {
    const energy = prefix[offset + side] - prefix[offset];
    const center = offset + side / 2;
    const centerWeight = 1 - Math.abs(center - long / 2) / (long / 2);
    const score = energy * (0.75 + 0.25 * centerWeight);
    if (score > bestScore) {
      bestScore = score;
      bestOffset = offset;
    }
  }

  const percent = span === 0 ? 50 : (bestOffset / span) * 100;
  const rounded = Math.round(percent * 10) / 10;
  return horizontal ? `${rounded}% 50%` : `50% ${rounded}%`;
}

/** 1:1 裁切保留主体：能量最高且偏中心的正方形窗口，结果缓存供渲染复用。 */
export function useSquareCrop(src: string): string {
  const [position, setPosition] = useState(cache.get(src) ?? '50% 50%');

  useEffect(() => {
    const cached = cache.get(src);
    if (cached) {
      setPosition(cached);
      return;
    }

    const handle = delayRender(`square-crop ${src}`);
    const image = new Image();
    image.onload = () => {
      const next = computeCropPosition(image);
      cache.set(src, next);
      setPosition(next);
      continueRender(handle);
    };
    image.onerror = () => {
      cache.set(src, '50% 50%');
      setPosition('50% 50%');
      continueRender(handle);
    };
    image.src = src;
  }, [src]);

  return position;
}