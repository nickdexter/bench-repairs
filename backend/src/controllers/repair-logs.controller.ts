import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Request, Response } from "express";
import { db } from "../config/db.js";
import { AppError } from "../errors/AppError.js";
import { sendSuccess } from "../utils/response.js";
import { parseIdParam } from "../utils/validators.js";
import { getRepairLogImageExtension, repairLogImageDirectory } from '../utils/repairLogImages.js';

const repairLogWithImagesQuery = `
    SELECT
        repair_logs.*,
        COALESCE(
            json_agg(
                json_build_object('id', repair_log_images.id, 'image_url', repair_log_images.image_url)
                ORDER BY repair_log_images.id
            ) FILTER (WHERE repair_log_images.id IS NOT NULL),
            '[]'::json
        ) AS images
    FROM repair_logs
    LEFT JOIN repair_log_images ON repair_log_images.repair_log_id = repair_logs.id
`;

export const getRepairLogs = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogs = await db.any(
        `${repairLogWithImagesQuery}
         WHERE repair_logs.repair_id = $1
         GROUP BY repair_logs.id
         ORDER BY repair_logs.created_at DESC`,
        [repairId],
    );

    sendSuccess(res, repairLogs, 200);
}

export const getRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);

    const repairLog = await db.oneOrNone(
        `${repairLogWithImagesQuery}
         WHERE repair_logs.id = $1 AND repair_logs.repair_id = $2
         GROUP BY repair_logs.id`,
        [repairLogId, repairId],
    );
    if (!repairLog) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, repairLog, 200);
}

export const createRepairLog = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const content = req.body.content || null;
    const files = Array.isArray(req.files) ? req.files : [];

    if (!content && files.length === 0) {
        throw new AppError('Add a message or at least one image to the log entry', 400, 'EMPTY_REPAIR_LOG');
    }

    const preparedImages = files.map((file) => {
        const extension = getRepairLogImageExtension(file.buffer);
        if (!extension) {
            throw new AppError('Uploaded files must be valid JPEG, PNG, or WebP images', 415, 'INVALID_IMAGE');
        }

        const filename = `${randomUUID()}${extension}`;
        return {
            imageUrl: `/uploads/repair-log-images/${filename}`,
            path: path.join(repairLogImageDirectory, filename),
            buffer: file.buffer,
        };
    });

    await mkdir(repairLogImageDirectory, { recursive: true });

    const writtenPaths: string[] = [];
    try {
        for (const image of preparedImages) {
            await writeFile(image.path, image.buffer, { flag: 'wx' });
            writtenPaths.push(image.path);
        }

        const newRepairLog = await db.tx(async (transaction) => {
            const log = await transaction.one(
                `INSERT INTO repair_logs (repair_id, content)
                 VALUES ($1, $2)
                 RETURNING *`,
                [repairId, content],
            );
            const images = [];

            for (const image of preparedImages) {
                const savedImage = await transaction.one(
                    `INSERT INTO repair_log_images (repair_log_id, image_url)
                     VALUES ($1, $2)
                     RETURNING id, image_url`,
                    [log.id, image.imageUrl],
                );
                images.push(savedImage);
            }

            return { ...log, images };
        });

        sendSuccess(res, newRepairLog, 201);
    } catch (error) {
        for (const imagePath of writtenPaths) {
            try {
                await unlink(imagePath);
            } catch (cleanupError) {
                console.error('Failed to remove repair log image after log creation failed:', cleanupError);
            }
        }
        throw error;
    }
}

export const updateRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);
    const hasContent = req.body.content !== undefined;
    const content = req.body.content ?? null;

    const updated = await db.oneOrNone(
        `UPDATE repair_logs
         SET content = CASE WHEN $1 THEN $2 ELSE content END
         WHERE id = $3 AND repair_id = $4
         RETURNING id`,
        [hasContent, content, repairLogId, repairId],
    );

    if (!updated) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    const updatedRepairLog = await db.one(
        `${repairLogWithImagesQuery}
         WHERE repair_logs.id = $1 AND repair_logs.repair_id = $2
         GROUP BY repair_logs.id`,
        [repairLogId, repairId],
    );
    sendSuccess(res, updatedRepairLog, 200);
}

export const deleteRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);

    const deleted = await db.tx(async (transaction) => {
        const log = await transaction.oneOrNone(
            `SELECT repair_logs.*, COALESCE(
                json_agg(repair_log_images.image_url) FILTER (WHERE repair_log_images.id IS NOT NULL),
                '[]'::json
             ) AS image_urls
             FROM repair_logs
             LEFT JOIN repair_log_images ON repair_log_images.repair_log_id = repair_logs.id
             WHERE repair_logs.id = $1 AND repair_logs.repair_id = $2
             GROUP BY repair_logs.id`,
            [repairLogId, repairId],
        );

        if (!log) return null;

        await transaction.none(
            'DELETE FROM repair_logs WHERE id = $1 AND repair_id = $2',
            [repairLogId, repairId],
        );

        return log;
    });

    if (!deleted) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    const imageUrls: string[] = deleted.image_urls;
    const cleanupResults = await Promise.allSettled(
        imageUrls.map((imageUrl) => unlink(path.join(repairLogImageDirectory, path.basename(imageUrl)))),
    );
    cleanupResults.forEach((result) => {
        if (result.status === 'rejected' && (result.reason as NodeJS.ErrnoException).code !== 'ENOENT') {
            console.error('Failed to remove deleted repair log image:', result.reason);
        }
    });

    sendSuccess(res, deleted, 200);
}
