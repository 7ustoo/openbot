import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

interface Point {
  x: number;
  y: number;
}

interface TestWindow {
  sampleImage: string;
  width: number;
  height: number;
}

function readFrame({ sampleImage, width, height }: TestWindow) {
  const pixels = readFileSync(`${sampleImage}.rgbx`);
  assert.equal(pixels.length, width * height * 4);
  return pixels;
}

function locate(pixels: Buffer, { width, height }: TestWindow, color: Buffer) {
  let left = width,
    top = height,
    right = -1,
    bottom = -1,
    count = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (
      Math.abs(pixels.readUInt8(offset) - color.readUInt8(0)) >= 28 ||
      Math.abs(pixels.readUInt8(offset + 1) - color.readUInt8(1)) >= 28 ||
      Math.abs(pixels.readUInt8(offset + 2) - color.readUInt8(2)) >= 28
    )
      continue;
    const x = (offset / 4) % width;
    const y = Math.floor(offset / 4 / width);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
    count++;
  }
  const w = right + 1 - left;
  const h = bottom + 1 - top;
  if (Math.min(w, h) < 6 || count < w * h * 0.8 || w * h > width * height * 0.07) return null;
  return { x: (left + right + 1) / 2, y: (top + bottom + 1) / 2, w, h, count };
}

export function followTestTarget(window: TestWindow, initial: Point) {
  const { width, height } = window;
  const first = readFrame(window);
  const x = (initial.x * width) / 1000;
  const y = (initial.y * height) / 1000;
  const index = (Math.floor(y) * width + Math.floor(x)) * 4;
  assert.ok(x >= 0 && x < width && y >= 0 && y < height);
  const color = Buffer.from(first.subarray(index, index + 3));
  const shape = locate(first, window, color);
  assert.ok(
    shape && Math.abs(shape.x - x) < shape.w / 2 && Math.abs(shape.y - y) < shape.h / 2,
    "The model must select one distinct target.",
  );
  let last = shape;
  return (): Point | null => {
    const found = locate(readFrame(window), window, color);
    if (
      !found ||
      Math.abs(found.w - shape.w) > 1 ||
      Math.abs(found.h - shape.h) > 1 ||
      Math.abs(found.count - shape.count) > shape.count * 0.08 ||
      Math.hypot(last.x - found.x, last.y - found.y) < Math.min(shape.w, shape.h) * 0.6
    )
      return null;
    last = found;
    return { x: (found.x * 1000) / width, y: (found.y * 1000) / height };
  };
}
