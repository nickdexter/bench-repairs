import multer from 'multer';
import { AppError } from '../errors/AppError.js';

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadRepairLogImages = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 10 },
    fileFilter: (_req, file, callback) => {
        if (!allowedImageTypes.has(file.mimetype)) {
            callback(new AppError('Images must be JPEG, PNG, or WebP files', 415, 'UNSUPPORTED_IMAGE_TYPE'));
            return;
        }

        callback(null, true);
    },
});
