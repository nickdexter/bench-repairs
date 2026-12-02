import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRepairLogSchema, updateRepairLogSchema } from '../schemas/repair-log.schema.js';
import { createRepairLog, deleteRepairLog, getRepairLog, getRepairLogs, updateRepairLog } from '../controllers/repair-logs.controller.js';
import { uploadRepairLogImages } from '../middleware/uploadRepairLogImages.js';

const router = Router({ mergeParams: true });

router.get('/', getRepairLogs);
router.get('/:id', getRepairLog);
router.post('/', uploadRepairLogImages.array('images', 10), validate(createRepairLogSchema), createRepairLog);
router.patch('/:id', validate(updateRepairLogSchema), updateRepairLog);
router.delete('/:id', deleteRepairLog);

export default router;