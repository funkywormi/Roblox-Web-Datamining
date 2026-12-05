/** Tiles across the row when it is wide enough to hold them at full size. */
export const VISIBLE_DROPS = 6;

/** Gap between tiles. Matches `gap-large` on the drops row. */
export const DROP_GAP_PX = 16;

/**
 * Smallest tile width. Just under the size of one tile when six fill the 850px row,
 * so a wide row still shows six and a narrow row scrolls instead of shrinking them.
 */
export const TILE_MIN_PX = 120;

/** How many full tiles fit in the row at the given tile width. */
export const visibleDropCount = (
  rowWidth: number,
  tileWidth = TILE_MIN_PX,
  gap = DROP_GAP_PX,
): number => {
  const stride = tileWidth + gap;
  if (rowWidth <= 0 || stride <= 0) {
    return 1;
  }
  // The small bias keeps an exact fit (six tiles filling the row) from flooring to five.
  return Math.max(1, Math.floor((rowWidth + gap) / stride + 1e-4));
};

/**
 * Index of the tile that should sit at the left edge.
 * The first drop that is not expired, clamped so the row is never scrolled past its end.
 */
export const initialDropIndex = (
  drops: { isExpired?: boolean }[],
  visibleCount = VISIBLE_DROPS,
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
  visibleCount = VISIBLE_DROPS,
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
