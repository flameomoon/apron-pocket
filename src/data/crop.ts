/** Choosing which part of a photo shows. The photo sits in a frame that it always covers. */
export type Size = { width: number; height: number };
/** `zoom` is 1 when the photo just covers the frame. `x` and `y` are how far its middle is from the frame's, in the frame's own points. */
export type Placed = { zoom: number; x: number; y: number };

export const MOST_ZOOM = 4;
export const START: Placed = { zoom: 1, x: 0, y: 0 };

/** How big the photo is drawn. */
export const drawn = (photo: Size, frame: Size, zoom: number): Size => {
  const scale = Math.max(frame.width / photo.width, frame.height / photo.height) * zoom;
  return { width: photo.width * scale, height: photo.height * scale };
};

const within = (n: number, most: number) => Math.min(Math.max(n, -most), most) + 0;

/** The nearest place that leaves no gap at the frame's edges. */
export function settle({ zoom, x, y }: Placed, photo: Size, frame: Size): Placed {
  const z = Math.min(Math.max(zoom, 1), MOST_ZOOM);
  const { width, height } = drawn(photo, frame, z);
  return { zoom: z, x: within(x, (width - frame.width) / 2), y: within(y, (height - frame.height) / 2) };
}

/** Zooms around a point, so what's under the fingers stays there. `at` is measured from the frame's middle. */
export const zoomTo = (now: Placed, zoom: number, at = { x: 0, y: 0 }): Placed => {
  const by = Math.min(Math.max(zoom, 1), MOST_ZOOM) / now.zoom;
  return { zoom: now.zoom * by, x: at.x - (at.x - now.x) * by, y: at.y - (at.y - now.y) * by };
};

/** The part of the photo inside the frame, in whole pixels of the photo. */
export function cropOf(placed: Placed, photo: Size, frame: Size) {
  const { zoom, x, y } = settle(placed, photo, frame);
  const perPoint = photo.width / drawn(photo, frame, zoom).width;
  const width = Math.min(Math.round(frame.width * perPoint), photo.width), height = Math.min(Math.round(frame.height * perPoint), photo.height);
  const from = (whole: number, part: number, moved: number) => Math.min(Math.max(Math.round((whole - part) / 2 - moved * perPoint), 0), whole - part);
  return { originX: from(photo.width, width, x), originY: from(photo.height, height, y), width, height };
}
