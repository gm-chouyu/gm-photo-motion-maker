export const FPS = 30;

const dimensions = {
  '9:16': {width: 1080, height: 1920},
  '16:9': {width: 1920, height: 1080},
  '3:4': {width: 1080, height: 1440},
  '4:3': {width: 1440, height: 1080},
  '1:1': {width: 1080, height: 1080},
};

export function getVideoFormat(ratio: string) {
  if (typeof ratio !== 'string' || !Object.hasOwn(dimensions, ratio)) {
    throw new Error(`Unsupported video ratio: ${ratio}. Choose ${Object.keys(dimensions).join(', ')}.`);
  }
  return {ratio, ...dimensions[ratio as keyof typeof dimensions]};
}
