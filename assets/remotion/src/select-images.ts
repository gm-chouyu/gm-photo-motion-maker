import {BEST_PHOTO_COUNT} from './spec.ts';

export function selectImages<T>(images: readonly T[]): T[] {
  if (images.length <= BEST_PHOTO_COUNT) {
    return [...images];
  }

  if (BEST_PHOTO_COUNT === 1) {
    return [images[Math.round((images.length - 1) / 2)]];
  }

  return Array.from({length: BEST_PHOTO_COUNT}, (_, index) => (
    images[Math.round(index * (images.length - 1) / (BEST_PHOTO_COUNT - 1))]
  ));
}
