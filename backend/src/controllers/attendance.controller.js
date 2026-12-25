import { attendanceService } from '../services/attendance.service.js';

export const attendanceController = {
  async sheet(req, res) {
    res.json(await attendanceService.sheet(req.params.id, req.validated.query.date, req.auth.profile));
  },
  async save(req, res) {
    res.json({ data: await attendanceService.save(req.params.id, req.body, req.auth.profile) });
  },
  async mine(req, res) {
    res.json(await attendanceService.mine(req.auth.profile, req.validated.query));
  },
};
