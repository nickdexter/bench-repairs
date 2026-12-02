import { z } from 'zod';

export const createRepairLogSchema = z.object({
    content: z.preprocess(
        (value) => typeof value === 'string' && value.trim() === '' ? null : value,
        z.string().trim().nullable().optional(),
    ),
});

export const updateRepairLogSchema = z.object({
    content: z.preprocess(
        (value) => typeof value === 'string' && value.trim() === '' ? null : value,
        z.string().trim().nullable().optional(),
    ),
});

export type CreateRepairLogInput = z.infer<typeof createRepairLogSchema>;
export type UpdateRepairLogInput = z.infer<typeof updateRepairLogSchema>;