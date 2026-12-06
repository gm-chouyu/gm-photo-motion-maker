export function getGridTiming(durationInFrames: number, bestPhotoCount: number) {
  const fullscreenStart = Math.max(2, Math.min(
    Math.round(durationInFrames * 4 / 16),
    durationInFrames - bestPhotoCount,
  ));
  const introEnd = Math.max(1, Math.min(
    Math.round(durationInFrames * 3 / 16),
    fullscreenStart - 1,
  ));
  return {fullscreenStart, introEnd};
}
