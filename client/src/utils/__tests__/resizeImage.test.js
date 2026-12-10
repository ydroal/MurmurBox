import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resizeImage, MAX_EDGE, QUALITY } from '@/utils/resizeImage';

const jpeg = (name = 'a.jpg') => new File(['x'], name, { type: 'image/jpeg' });

describe('resizeImage', () => {
  let drawImage;
  let fillRect;
  let canvas;
  let bitmap;

  beforeEach(() => {
    drawImage = vi.fn();
    fillRect = vi.fn();
    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage, fillRect, fillStyle: '' })),
      toBlob: vi.fn((cb, type, quality) => cb(new Blob(['small'], { type })))
    };
    const createElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(tag => (tag === 'canvas' ? canvas : createElement(tag)));
    bitmap = { width: 2048, height: 1024, close: vi.fn() };
    globalThis.createImageBitmap = vi.fn(() => Promise.resolve(bitmap));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete globalThis.createImageBitmap;
  });

  it('shrinks the long edge to 512px and keeps the aspect ratio', async () => {
    const blob = await resizeImage(jpeg());
    expect(canvas.width).toBe(512);
    expect(canvas.height).toBe(256);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 512, 256);
    expect(blob.type).toBe('image/jpeg');
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', QUALITY);
  });

  it('handles portrait images', async () => {
    bitmap.width = 1000;
    bitmap.height = 4000;
    await resizeImage(jpeg());
    expect(canvas.height).toBe(MAX_EDGE);
    expect(canvas.width).toBe(128);
  });

  it('does not enlarge small images', async () => {
    bitmap.width = 200;
    bitmap.height = 100;
    await resizeImage(jpeg());
    expect(canvas.width).toBe(200);
    expect(canvas.height).toBe(100);
  });

  it('paints a white background before drawing (JPEG has no transparency)', async () => {
    await resizeImage(jpeg());
    expect(fillRect).toHaveBeenCalledWith(0, 0, 512, 256);
    expect(fillRect.mock.invocationCallOrder[0]).toBeLessThan(drawImage.mock.invocationCallOrder[0]);
  });

  it('reads the EXIF orientation and releases the bitmap', async () => {
    await resizeImage(jpeg());
    expect(globalThis.createImageBitmap).toHaveBeenCalledWith(expect.any(File), { imageOrientation: 'from-image' });
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('rejects files that are not images, without decoding them', async () => {
    await expect(resizeImage(new File(['x'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow('Not an image file');
    await expect(resizeImage(null)).rejects.toThrow('Not an image file');
    expect(globalThis.createImageBitmap).not.toHaveBeenCalled();
  });

  it('rejects when the image cannot be decoded', async () => {
    globalThis.createImageBitmap = vi.fn(() => Promise.reject(new Error('decode failed')));
    await expect(resizeImage(jpeg())).rejects.toThrow('decode failed');
  });

  it('rejects when encoding returns nothing, and still releases the bitmap', async () => {
    canvas.toBlob = vi.fn(cb => cb(null));
    await expect(resizeImage(jpeg())).rejects.toThrow('Failed to encode image');
    expect(bitmap.close).toHaveBeenCalled();
  });
});
