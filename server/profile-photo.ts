import { decodeImage } from './public-verification.ts';
import { profilePhotoMaxBytes, profilePhotoMaxSide } from '../src/public-profile.ts';

function dimensions(bytes: Buffer, mime: string): [number, number] | undefined {
  if (mime === 'image/png') {
    if (bytes.length >= 33 && bytes.readUInt32BE(8) === 13 && bytes.toString('ascii', 12, 16) === 'IHDR') {
      return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    }
    return;
  }
  // JPEG frame headers give dimensions before compressed scan data begins.
  for (let offset = 2; offset + 3 < bytes.length;) {
    if (bytes[offset++] !== 0xff) return;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === undefined || marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) return;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) return;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 8) return;
      return [bytes.readUInt16BE(offset + 5), bytes.readUInt16BE(offset + 3)];
    }
    offset += length;
  }
}

export function decodeProfilePhoto(value: string) {
  const image = decodeImage(value);
  if (image.bytes.length > profilePhotoMaxBytes) throw Object.assign(new Error('Profile photo too large'), { status: 413 });
  const size = dimensions(image.bytes, image.mime);
  if (!size || size.some(side => side < 1 || side > profilePhotoMaxSide)) {
    throw Object.assign(new Error('Invalid profile photo'), { status: 400 });
  }
  return image;
}
