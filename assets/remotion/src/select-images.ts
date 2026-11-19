export const MIN_INPUT_IMAGES = 5;
export const MAX_INPUT_IMAGES = 30;

export function isSupportedPhotoCount(count: unknown): count is number {
  return typeof count === 'number' && Number.isInteger(count) &&
    count >= MIN_INPUT_IMAGES && count <= MAX_INPUT_IMAGES;
}

export function selectImages<T>(images: readonly T[], bestPhotoCount: number): T[] {
  if (images.length <= bestPhotoCount) {
    return [...images];
  }

  return Array.from({length: bestPhotoCount}, (_, index) => (
    images[Math.round(index * (images.length - 1) / (bestPhotoCount - 1))]
  ));
}
