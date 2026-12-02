import path from 'node:path';

export const repairLogImageDirectory = path.resolve(
    process.env.REPAIR_LOG_IMAGE_DIR ?? path.join(process.cwd(), 'uploads', 'repair-log-images'),
);

export function getRepairLogImageExtension(buffer: Buffer): string | null {
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return '.webp';

    return null;
}
