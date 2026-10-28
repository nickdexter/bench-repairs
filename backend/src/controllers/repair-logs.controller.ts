import type { Request, Response } from "express";
import { db } from "../config/db.js";
import { sendSuccess } from "../utils/response.js";
import { parseIdParam } from "../utils/validators.js";
import { AppError } from "../errors/AppError.js";

export const getRepairLogs = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogs = await db.any('SELECT * FROM repair_logs WHERE repair_id = $1 ORDER BY created_at DESC', [repairId]);

    sendSuccess(res, repairLogs, 200);
}

export const getRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);

    const repairLog = await db.oneOrNone('SELECT * FROM repair_logs WHERE id = $1 AND repair_id = $2', [repairLogId, repairId]);
    if (!repairLog) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, repairLog, 200);
}

export const createRepairLog = async (req: Request<{ repairId: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const { content } = req.body;

    const query = `
        INSERT INTO repair_logs (repair_id, content) 
        VALUES ($1, $2) 
        RETURNING *;
    `;
    const newRepairLog = await db.one(query, [repairId, content]);

    sendSuccess(res, newRepairLog, 201);
}

export const updateRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);
    const { content } = req.body;

    const query = `
        UPDATE repair_logs
        SET content = COALESCE($1, content)
        WHERE id = $2 AND repair_id = $3
        RETURNING *;
        `;
    const updatedRepairLog = await db.oneOrNone(query, [content, repairLogId, repairId]);

    if (!updatedRepairLog) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, updatedRepairLog, 200);
}

export const deleteRepairLog = async (req: Request<{ repairId: string; id: string }>, res: Response): Promise<void> => {
    const repairId = parseIdParam(req.params.repairId);
    const repairLogId = parseIdParam(req.params.id);

    const query = `
        DELETE FROM repair_logs
        WHERE id = $1 AND repair_id = $2
        RETURNING *;
        `;
    const deletedRepairLog = await db.oneOrNone(query, [repairLogId, repairId]);

    if (!deletedRepairLog) {
        throw new AppError('Repair log not found', 404, 'NOT_FOUND');
    }

    sendSuccess(res, deletedRepairLog, 200);
}
