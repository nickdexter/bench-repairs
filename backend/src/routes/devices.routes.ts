import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { getDevices, getDevice, createDevice, updateDevice, deleteDevice } from '../controllers/devices.controller.js';
import { createDeviceSchema, updateDeviceSchema } from '../schemas/devices.schema.js';
import { uploadDeviceImage } from '../middleware/uploadDeviceImage.js';

const router = Router();

router.get('/', getDevices);
router.get('/:id', getDevice);
router.post('/', uploadDeviceImage.single('image'), validate(createDeviceSchema), createDevice);
router.patch('/:id', uploadDeviceImage.single('image'), validate(updateDeviceSchema), updateDevice);
router.delete('/:id', deleteDevice);

export default router;