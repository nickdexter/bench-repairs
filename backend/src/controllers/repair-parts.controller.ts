import type { Request, Response } from "express";
import { db } from "../config/db.js";
import { sendSuccess } from "../utils/response.js";
import { parseIdParam } from "../utils/validators.js";
import { AppError } from "../errors/AppError.js";

export const getRepairParts = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairParts = await db.any('SELECT * FROM repair_parts WHERE repair_id = $1', [repairId]);

    sendSuccess(res, repairParts, 200);
}

export const getRepairPart = async (req: Request<{ id: string, repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const partId = parseIdParam(req.params.id);

    const repairPart = await db.oneOrNone('SELECT * FROM repair_parts WHERE repair_id = $1 AND id = $2', [repairId, partId]);
    if (!repairPart) {
        throw new AppError('Repair part not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, repairPart, 200);
}

export const createRepairPart = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const { quantity_used } = req.body;
    const repairId = parseIdParam(req.params.repairId);
    const partId = parseIdParam(req.body.partId);

    const newRepairPart = await db.tx(async (transaction) => {
        const updatedPart = await transaction.oneOrNone(
            `UPDATE parts
             SET quantity = quantity - $1
             WHERE id = $2 AND quantity >= $1
             RETURNING id`,
            [quantity_used, partId],
        );

        if (!updatedPart) {
            const part = await transaction.oneOrNone('SELECT id, quantity FROM parts WHERE id = $1', [partId]);
            if (!part) {
                throw new AppError('Part not found', 404, 'NOT_FOUND');
            }
            throw new AppError('Insufficient part stock', 409, 'INSUFFICIENT_STOCK');
        }

        return transaction.one(
            `INSERT INTO repair_parts (repair_id, part_id, quantity_used)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [repairId, partId, quantity_used],
        );
    });

    sendSuccess(res, newRepairPart, 201);
}

export const updateRepairPart = async (req: Request<{ id: string, repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairPartId = parseIdParam(req.params.id);
    const { quantity_used } = req.body;

    const updatedRepairPart = await db.tx(async (transaction) => {
        const currentRepairPart = await transaction.oneOrNone(
            'SELECT * FROM repair_parts WHERE id = $1 AND repair_id = $2 FOR UPDATE',
            [repairPartId, repairId],
        );

        if (!currentRepairPart) {
            throw new AppError('Repair part not found', 404, 'NOT_FOUND');
        }

        const quantityDelta = quantity_used - currentRepairPart.quantity_used;
        if (quantityDelta > 0) {
            const updatedPart = await transaction.oneOrNone(
                `UPDATE parts
                 SET quantity = quantity - $1
                 WHERE id = $2 AND quantity >= $1
                 RETURNING id`,
                [quantityDelta, currentRepairPart.part_id],
            );
            if (!updatedPart) {
                throw new AppError('Insufficient part stock', 409, 'INSUFFICIENT_STOCK');
            }
        } else if (quantityDelta < 0) {
            await transaction.none(
                'UPDATE parts SET quantity = quantity + $1 WHERE id = $2',
                [-quantityDelta, currentRepairPart.part_id],
            );
        }

        return transaction.one(
            `UPDATE repair_parts
             SET quantity_used = $1
             WHERE id = $2 AND repair_id = $3
             RETURNING *`,
            [quantity_used, repairPartId, repairId],
        );
    });

    if (!updatedRepairPart) {
        throw new AppError('Repair part not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, updatedRepairPart, 200);
}

export const deleteRepairPart = async (req: Request<{ id: string, repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairPartId = parseIdParam(req.params.id);

    const deletedRepairPart = await db.tx(async (transaction) => {
        const repairPart = await transaction.oneOrNone(
            'SELECT * FROM repair_parts WHERE id = $1 AND repair_id = $2 FOR UPDATE',
            [repairPartId, repairId],
        );
        if (!repairPart) {
            throw new AppError('Repair part not found', 404, 'NOT_FOUND');
        }

        await transaction.none(
            'UPDATE parts SET quantity = quantity + $1 WHERE id = $2',
            [repairPart.quantity_used, repairPart.part_id],
        );

        return transaction.one(
            'DELETE FROM repair_parts WHERE id = $1 AND repair_id = $2 RETURNING *',
            [repairPartId, repairId],
        );
    });

    sendSuccess(res, deletedRepairPart, 200);
}
