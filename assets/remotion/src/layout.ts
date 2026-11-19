import {BEST_PHOTO_COUNT, HEIGHT, WIDTH} from './spec.ts';

const GAP = 28;
const SIDE_MARGIN = 70;
const MAX_GRID_HEIGHT = 1564;

export function getGridLayout(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > BEST_PHOTO_COUNT) {
    throw new RangeError(`Grid layout expects 1–${BEST_PHOTO_COUNT} photos.`);
  }

  let columns = 1;
  if (count > 12) {
    columns = Math.max(4, Math.ceil(Math.sqrt(count * 0.75)));
  } else if (count > 6) {
    columns = 3;
  } else if (count > 1) {
    columns = 2;
  }

  const rows = Math.ceil(count / columns);
  const width = WIDTH - SIDE_MARGIN * 2;
  const gap = Math.min(GAP, width / (2 * columns), MAX_GRID_HEIGHT / (2 * rows));
  const cellWidth = (width - (columns - 1) * gap) / columns;
  const scaledCellHeight = (MAX_GRID_HEIGHT - (rows - 1) * gap) / rows;
  let cellHeight = Math.min(370, scaledCellHeight);
  if (count === 1) {
    cellHeight = width;
  } else if (rows <= 3) {
    cellHeight = 474;
  }
  const height = rows * cellHeight + (rows - 1) * gap;

  const cells = Array.from({length: count}, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const rowSize = Math.min(columns, count - row * columns);
    const rowWidth = rowSize * cellWidth + (rowSize - 1) * gap;
    return {
      x: (width - rowWidth) / 2 + column * (cellWidth + gap),
      y: row * (cellHeight + gap),
    };
  });

  return {
    columns,
    rows,
    gap,
    width,
    height,
    x: (WIDTH - width) / 2,
    y: (HEIGHT - height) / 2,
    cellWidth,
    cellHeight,
    cells,
  };
}
