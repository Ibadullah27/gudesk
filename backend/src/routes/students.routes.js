import { Router } from 'express';
import { studentsController } from '../controllers/students.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { listStudentsSchema, studentIdSchema, studentRecordQuerySchema } from '../schemas/students.schemas.js';

const router = Router();
router.use(authenticate, requireRole('admin', 'teacher'));
router.get('/', validate(listStudentsSchema, 'query'), studentsController.list);
router.get('/:id/record', validate(studentIdSchema, 'params'), validate(studentRecordQuerySchema, 'query'), studentsController.record);

export default router;
