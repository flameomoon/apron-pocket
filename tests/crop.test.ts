import { expect, it } from 'vitest';
import { cropOf, MOST_ZOOM, settle, START, zoomTo } from '../src/data/crop';

const tall = { width: 1000, height: 2000 }, wide = { width: 2000, height: 1000 }, frame = { width: 300, height: 200 };

it('starts in the middle, as wide as it can', () => {
  expect(cropOf(START, tall, frame)).toEqual({ originX: 0, originY: 667, width: 1000, height: 667 });
  expect(cropOf(START, wide, frame)).toEqual({ originX: 250, originY: 0, width: 1500, height: 1000 });
});
it('never shows past the edge of the photo', () => {
  expect(settle({ zoom: 0.2, x: 50, y: 9999 }, tall, frame)).toEqual({ zoom: 1, x: 0, y: 200 });
  for (const x of [-9999, 9999]) for (const y of [-9999, 9999]) for (const zoom of [1, 1.7, 9]) {
    const c = cropOf({ zoom, x, y }, tall, frame);
    expect(Math.min(c.originX, c.originY, tall.width - c.originX - c.width, tall.height - c.originY - c.height)).toBeGreaterThanOrEqual(0);
  }
});
it('dragging down shows more of the top, and zooming shows less', () => {
  expect(cropOf({ ...START, y: 200 }, tall, frame).originY).toBe(0);
  expect(cropOf({ ...START, zoom: 2 }, tall, frame)).toMatchObject({ width: 500, height: 333, originX: 250 });
});
it('keeps what is under the fingers in place while zooming', () => {
  const at = { x: 60, y: -40 };
  const now = zoomTo({ zoom: 1, x: 10, y: 20 }, 2, at);
  expect(now).toEqual({ zoom: 2, x: -40, y: 80 });
  expect(zoomTo(now, 99).zoom).toBe(MOST_ZOOM);
});
