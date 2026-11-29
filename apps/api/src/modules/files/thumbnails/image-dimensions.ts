/*
 * Reads an image's declared width and height from its header, without
 * decoding it. A small file can declare enormous dimensions (a
 * "decompression bomb"); decoding it would allocate width × height × 4 bytes
 * inside the API process. Thumbnails check these numbers first.
 *
 * Covers the raster types thumbnails accept: PNG, JPEG, GIF, WebP, AVIF.
 * Returns null when the header can't be read; callers treat that as "do not
 * decode".
 */

export type ImageDimensions = { width: number; height: number };

/** Largest image a thumbnail will decode: 50 megapixels (~200 MB RGBA). */
export const MAX_THUMBNAIL_SOURCE_PIXELS = 50_000_000;

export function readImageDimensions(source: Buffer): ImageDimensions | null {
  return (
    readPng(source) ??
    readGif(source) ??
    readWebp(source) ??
    readJpeg(source) ??
    readAvif(source)
  );
}

function readPng(b: Buffer): ImageDimensions | null {
  // Signature, then the IHDR chunk: length(4) "IHDR"(4) width(4) height(4).
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
  if (b.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function readGif(b: Buffer): ImageDimensions | null {
  if (b.length < 10 || b.toString('ascii', 0, 3) !== 'GIF') return null;
  return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
}

function readWebp(b: Buffer): ImageDimensions | null {
  if (
    b.length < 30 ||
    b.toString('ascii', 0, 4) !== 'RIFF' ||
    b.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return null;
  }
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    // 24-bit canvas width - 1 and height - 1.
    return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ') {
    return {
      width: b.readUInt16LE(26) & 0x3fff,
      height: b.readUInt16LE(28) & 0x3fff,
    };
  }
  return null;
}

function readJpeg(b: Buffer): ImageDimensions | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) return null;
    const marker = b[offset + 1];
    if (marker === 0xff) {
      offset += 1; // fill byte
      continue;
    }
    // Start-of-frame markers carry the size: C0–CF except C4, C8 and CC.
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc
    ) {
      return {
        height: b.readUInt16BE(offset + 5),
        width: b.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + b.readUInt16BE(offset + 2);
  }
  return null;
}

function readAvif(b: Buffer): ImageDimensions | null {
  // ISO BMFF: "ftyp" brand avif/avis, then an "ispe" box (version/flags,
  // width, height) inside the metadata. It sits near the start of the file.
  if (b.length < 12 || b.toString('ascii', 4, 8) !== 'ftyp') return null;
  const end = Math.min(b.length, 64 * 1024);
  const ispe = b.subarray(0, end).indexOf('ispe', 0, 'ascii');
  if (ispe < 0 || ispe + 16 > b.length) return null;
  return { width: b.readUInt32BE(ispe + 8), height: b.readUInt32BE(ispe + 12) };
}
