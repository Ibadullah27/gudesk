import { studentsService } from '../services/students.service.js';

export const studentsController = {
  async list(req, res) {
    res.json(await studentsService.list(req.validated.query, req.auth.profile));
  },
  async record(req, res) {
    res.json({ data: await studentsService.record(req.params.id, req.validated.query.year, req.auth.profile) });
  },
};
