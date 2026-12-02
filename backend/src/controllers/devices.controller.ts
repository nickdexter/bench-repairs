import { db } from "../config/db.js";
import { sendSuccess } from "../utils/response.js";
import { type Request, type Response } from 'express';
import { parseIdParam } from "../utils/validators.js";
import { AppError } from "../errors/AppError.js";
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { deviceImageDirectory, getDeviceImageExtension } from '../utils/deviceImages.js';

export const getDevices = async (req: Request, res: Response): Promise<void> => {
    const parts = await db.any('SELECT * FROM devices');

    sendSuccess(res, parts, 200);
}

export const getDevice = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const deviceId = parseIdParam(req.params.id);
    const device = await db.oneOrNone('SELECT * FROM devices WHERE id = $1', [deviceId]);

    if (!device) {
        throw new AppError('Device not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, device, 200);
}

export const createDevice = async (req: Request, res: Response): Promise<void> => {
    const { name, category, serial_number, status, purchase_price, sold_price } = req.body;
    const imageFile = req.file;
    let imageUrl: string | null = null;
    let imagePath: string | null = null;

    if (imageFile) {
        const extension = getDeviceImageExtension(imageFile.buffer);
        if (!extension) {
            throw new AppError('Uploaded file is not a valid JPEG, PNG, or WebP image', 415, 'INVALID_IMAGE');
        }

        const filename = `${randomUUID()}${extension}`;
        imageUrl = `/uploads/device-images/${filename}`;
        imagePath = path.join(deviceImageDirectory, filename);
        await mkdir(deviceImageDirectory, { recursive: true });
        await writeFile(imagePath, imageFile.buffer, { flag: 'wx' });
    }

    const query = `
      INSERT INTO devices (name, category, serial_number, status, purchase_price, sold_price, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;
    const values = [name, category, serial_number, status, purchase_price, sold_price, imageUrl]

    try {
        const newDevice = await db.one(query, values);
        sendSuccess(res, newDevice, 201);
    } catch (error) {
        if (imagePath) {
            try {
                await unlink(imagePath);
            } catch (cleanupError) {
                console.error('Failed to remove device image after device creation failed:', cleanupError);
            }
        }
        throw error;
    }

}

export const updateDevice = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const deviceId = parseIdParam(req.params.id);
    const { name, category, serial_number, status, purchase_price, sold_price, remove_image } = req.body;
    const imageFile = req.file;
    const existingDevice = await db.oneOrNone(
        'SELECT image_url FROM devices WHERE id = $1',
        [deviceId],
    );
    if (!existingDevice) {
        throw new AppError('Device not found', 404, 'NOT_FOUND');
    }

    let imageUrl: string | null = null;
    let imagePath: string | null = null;

    if (imageFile) {
        const extension = getDeviceImageExtension(imageFile.buffer);
        if (!extension) {
            throw new AppError('Uploaded file is not a valid JPEG, PNG, or WebP image', 415, 'INVALID_IMAGE');
        }

        const filename = `${randomUUID()}${extension}`;
        imageUrl = `/uploads/device-images/${filename}`;
        imagePath = path.join(deviceImageDirectory, filename);
        await mkdir(deviceImageDirectory, { recursive: true });
        await writeFile(imagePath, imageFile.buffer, { flag: 'wx' });
    }

    let updatedDevice;
    try {
        updatedDevice = await db.oneOrNone(
            `UPDATE devices
             SET name = COALESCE($1, name),
                 category = COALESCE($2, category),
                 serial_number = COALESCE($3, serial_number),
                 status = COALESCE($4, status),
                 purchase_price = COALESCE($5, purchase_price),
                 sold_price = COALESCE($6, sold_price),
                 image_url = CASE WHEN $7 THEN $8 ELSE COALESCE($8, image_url) END
             WHERE id = $9
             RETURNING *`,
            [name, category, serial_number, status, purchase_price, sold_price, remove_image === true, imageUrl, deviceId],
        );

        if (!updatedDevice) {
            throw new AppError('Device not found', 404, 'NOT_FOUND');
        }
    } catch (error) {
        if (imagePath) {
            try {
                await unlink(imagePath);
            } catch (cleanupError) {
                console.error('Failed to remove device image after update failed:', cleanupError);
            }
        }
        throw error;
    }

    imagePath = null;
    const oldImageUrl: string | null = existingDevice.image_url;
    if (oldImageUrl && oldImageUrl !== updatedDevice.image_url) {
        try {
            await unlink(path.join(deviceImageDirectory, path.basename(oldImageUrl)));
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
                console.error('Failed to remove replaced device image:', error);
            }
        }
    }

    sendSuccess(res, updatedDevice, 200);
}

export const deleteDevice = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const deviceId = parseIdParam(req.params.id);
    const deletedDevice = await db.oneOrNone('DELETE FROM devices WHERE id = $1 RETURNING *', [deviceId]);

    if (!deletedDevice) {
        throw new AppError('Device not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, deletedDevice, 200);
}