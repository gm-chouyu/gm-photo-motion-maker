import {HEIGHT, MAX_GRID_IMAGES, MIN_INPUT_IMAGES, WIDTH} from './spec.ts';

const GAP = 28;
const SIDE_MARGIN = 70;

export function getGridLayout(count: number) {
  if (!Number.isInteger(count) || count < MIN_INPUT_IMAGES || count > MAX_GRID_IMAGES) {
    throw new RangeError('Grid layout expects 5 to 12 photos.');
  }

  const columns = count <= 6 ? 2 : 3;
  const rows = count <= 9 ? 3 : 4;
  const width = WIDTH - SIDE_MARGIN * 2;
  const cellWidth = (width - (columns - 1) * GAP) / columns;
  const cellHeight = rows === 3 ? 474 : 370;
  const height = rows * cellHeight + (rows - 1) * GAP;

  const cells = Array.from({length: count}, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const rowSize = Math.min(columns, count - row * columns);
    const rowWidth = rowSize * cellWidth + (rowSize - 1) * GAP;
    return {
      x: (width - rowWidth) / 2 + column * (cellWidth + GAP),
      y: row * (cellHeight + GAP),
    };
  });

  return {
    columns,
    rows,
    gap: GAP,
    width,
    height,
    x: (WIDTH - width) / 2,
    y: (HEIGHT - height) / 2,
    cellWidth,
    cellHeight,
    cells,
  };
}
