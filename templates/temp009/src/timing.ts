export function getInsTiming(fps: number) {
  return {
    introFrames: 3 * fps,
    popPeakOffset: Math.round(10 * fps / 30),
    popRecoilOffset: Math.round(30 * fps / 30),
    popEndOffset: Math.round(42 * fps / 30),
  };
}
