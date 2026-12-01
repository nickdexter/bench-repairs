import type { NextFunction, Request, Response } from "express";
import type { AppError } from "../errors/AppError.js";
import multer from 'multer';

export const errorHandler = (err: Error & Partial<AppError>, req: Request, res: Response, next: NextFunction) => {
    const isUploadError = err instanceof multer.MulterError;
    const statusCode = isUploadError
        ? err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
        : err.statusCode || 500;
    const errorCode = isUploadError
        ? err.code
        : err.errorCode || "INTERNAL_SERVER_ERROR";
    const message = err.message || "Internal Server Error";

    // Log the full stack trace for debugging (avoid in production logs if sensitive)
    console.error(err.stack);

    // Send a structured JSON error response to the client
    res.status(statusCode).json({
        success: false,
        error: {
            code: errorCode,
            message,
        }
    });
};