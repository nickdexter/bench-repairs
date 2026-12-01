import multer from 'multer';
import { AppError } from '../errors/AppError.js';

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadDeviceImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (!allowedImageTypes.has(file.mimetype)) {
            callback(new AppError('Image must be a JPEG, PNG, or WebP file', 415, 'UNSUPPORTED_IMAGE_TYPE'));
            return;
        }

        callback(null, true);
    },
});
