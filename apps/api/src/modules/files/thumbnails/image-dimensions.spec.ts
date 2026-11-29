import { createCanvas } from '@napi-rs/canvas';
import { readImageDimensions } from './image-dimensions';

describe('readImageDimensions', () => {
  const canvas = createCanvas(37, 23);
  canvas.getContext('2d').fillRect(0, 0, 37, 23);

  it.each(['png', 'jpeg', 'webp', 'avif'] as const)(
    'reads the size of a real %s without decoding it',
    async (format) => {
      const encoded =
        format === 'png'
          ? await canvas.encode('png')
          : format === 'avif'
            ? await canvas.encode('avif', { quality: 80 })
            : await canvas.encode(format, 80);

      expect(readImageDimensions(encoded)).toEqual({ width: 37, height: 23 });
    },
  );

  it('reads a GIF header', () => {
    const gif = Buffer.from('GIF89a\x25\x00\x17\x00\x00\x00\x00', 'latin1');
    expect(readImageDimensions(gif)).toEqual({ width: 37, height: 23 });
  });

  it('reports the declared size of a tiny file claiming huge dimensions', () => {
    // A PNG header declaring 100000 × 100000 pixels, with no image data.
    const bomb = Buffer.alloc(33);
    bomb.writeUInt32BE(0x89504e47, 0);
    bomb.writeUInt32BE(0x0d0a1a0a, 4);
    bomb.writeUInt32BE(13, 8);
    bomb.write('IHDR', 12, 'ascii');
    bomb.writeUInt32BE(100_000, 16);
    bomb.writeUInt32BE(100_000, 20);

    expect(readImageDimensions(bomb)).toEqual({
      width: 100_000,
      height: 100_000,
    });
  });

  it('returns null for something that is not an image', () => {
    expect(readImageDimensions(Buffer.from('%PDF-1.7 hello'))).toBeNull();
  });
});
