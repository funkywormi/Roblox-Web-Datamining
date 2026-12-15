/**
 * The drops row follows the profile page's Currently Wearing carousel
 * (`CollectionItemSize.Small` in `@rbx/discovery-sdui-components`).
 */

/** Smallest tile width before the row drops a column. */
export const TILE_MIN_PX = 150;

/** Columns the row keeps, shrinking tiles below TILE_MIN_PX, on narrow screens. */
const MIN_COLUMNS = 3;

/** Gap between tiles. Matches `gap-medium` on the drops row. */
export const DROP_GAP_PX = 12;

/** Share of the next tile left showing when the row scrolls, so it reads as a carousel. */
const PEEK_FRACTION = 0.15;

/** Columns in the widest row, which shows whole tiles with no peek. */
const MAX_COLUMNS = 6;

export type DropLayout = {
  /** Whole tiles in view, which is also how far one arrow click pages. */
  columns: number;
  tileWidth: number;
  /**
   * True at the column floor once tiles shrink below TILE_MIN_PX. The peek also leaves tiles just
   * under it after each wider breakpoint, but those stay full size so the badge does not flip
   * size as the row resizes.
   */
  isCompact: boolean;
};

/** Columns and tile width for a row of the given width. */
export const dropLayout = (rowWidth: number, dropCount: number): DropLayout => {
  if (rowWidth <= 0) {
    return { columns: MIN_COLUMNS, tileWidth: TILE_MIN_PX, isCompact: false };
  }
  const columns = Math.min(
    MAX_COLUMNS,
    Math.max(MIN_COLUMNS, Math.floor((rowWidth + DROP_GAP_PX) / (TILE_MIN_PX + DROP_GAP_PX))),
  );
  const peeks = dropCount > columns && columns < MAX_COLUMNS;
  const tilesInView = peeks ? columns + PEEK_FRACTION : columns;
  const tileWidth = (rowWidth - DROP_GAP_PX * (Math.ceil(tilesInView) - 1)) / tilesInView;
  return { columns, tileWidth, isCompact: columns === MIN_COLUMNS && tileWidth < TILE_MIN_PX };
};

/**
 * Index of the tile that should sit at the left edge.
 * The first drop that is not expired, clamped so the row is never scrolled past its end.
 */
export const initialDropIndex = (
  drops: { isExpired?: boolean }[],
  visibleCount: number,
): number => {
  const firstActive = drops.findIndex(drop => !drop.isExpired);
  if (firstActive <= 0) {
    return 0;
  }
  return Math.min(firstActive, Math.max(0, drops.length - visibleCount));
};

/**
 * One arrow click moves a full page, except the click that reaches either end,
 * which only covers the tiles left between the current offset and that end.
 */
export const pagedDropIndex = (
  currentIndex: number,
  direction: 1 | -1,
  dropCount: number,
  visibleCount: number,
): number => {
  const maxIndex = Math.max(0, dropCount - visibleCount);
  if (direction < 0) {
    return Math.max(0, currentIndex - visibleCount);
  }
  return Math.min(maxIndex, currentIndex + visibleCount);
};

/** Tile index from scrollLeft. RTL reports that offset as a negative value. */
export const dropIndexFromScroll = (scrollLeft: number, stride: number): number => {
  if (stride <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(Math.abs(scrollLeft) / stride));
};

/**
 * scrollLeft that places a tile at the start edge.
 * RTL browsers clamp a positive value to 0 and scroll with negative values.
 */
export const dropScrollLeft = (index: number, stride: number, isRtl: boolean): number =>
  (isRtl ? -1 : 1) * Math.max(0, index) * stride;
