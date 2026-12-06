import {BEST_PHOTO_COUNT, HEIGHT, WIDTH} from './spec.ts';
import {MIN_INPUT_IMAGES} from './select-images.ts';

const GAP = 28;
const SIDE_MARGIN = 70;
export function getGridLayout(count: number) {
  if (!Number.isInteger(count) || count < MIN_INPUT_IMAGES || count > BEST_PHOTO_COUNT) {
    throw new RangeError(`Grid layout expects ${MIN_INPUT_IMAGES}–${BEST_PHOTO_COUNT} photos.`);
  }

  let columns = 2;
  if (count > 12) {
    columns = Math.max(4, Math.ceil(Math.sqrt(count * 0.75)));
  } else if (count > 6) {
    columns = 3;
  }
  if (WIDTH >= HEIGHT) {
    columns = Math.min(count, Math.max(columns, Math.ceil(Math.sqrt(count * WIDTH / HEIGHT))));
  }

  const rows = Math.ceil(count / columns);
  const maxGridHeight = Math.min(1564, HEIGHT - SIDE_MARGIN * 2);
  const width = WIDTH - SIDE_MARGIN * 2;
  const gap = Math.min(GAP, width / (2 * columns), maxGridHeight / (2 * rows));
  const cellWidth = (width - (columns - 1) * gap) / columns;
  const scaledCellHeight = (maxGridHeight - (rows - 1) * gap) / rows;
  const cellHeight = Math.min(rows <= 3 ? 474 : 370, scaledCellHeight);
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
