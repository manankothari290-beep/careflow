const adminService = require('../services/admin.service');
const apiResponse = require('../utils/apiResponse');

const createDoctor = async (req, res, next) => {
  try {
    const result = await adminService.createDoctor(req.body);
    apiResponse.success(res, result, 201);
  } catch (err) {
    next(err);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const doctor = await adminService.updateDoctor(req.params.id, req.body);
    apiResponse.success(res, { doctor });
  } catch (err) {
    next(err);
  }
};

const markLeave = async (req, res, next) => {
  try {
    const { date, reason } = req.body;
    const result = await adminService.markLeave(req.params.id, { date, reason }, req.userId);
    apiResponse.success(res, result);
  } catch (err) {
    next(err);
  }
};

const listDoctors = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await adminService.listDoctors({
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
    });
    apiResponse.paginated(res, result.doctors, result.total, parseInt(page) || 1, parseInt(limit) || 20);
  } catch (err) {
    next(err);
  }
};

const getDoctorLeaves = async (req, res, next) => {
  try {
    const leaves = await adminService.getDoctorLeaves(req.params.id);
    apiResponse.success(res, { leaves });
  } catch (err) {
    next(err);
  }
};

const listAppointments = async (req, res, next) => {
  try {
    const { status, date, page, limit } = req.query;
    const result = await adminService.listAllAppointments({
      status,
      date,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
    });
    apiResponse.paginated(res, result.appointments, result.total, parseInt(page) || 1, parseInt(limit) || 20);
  } catch (err) {
    next(err);
  }
};

const getDashboard = async (req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    apiResponse.success(res, stats);
  } catch (err) {
    next(err);
  }
};

module.exports = { createDoctor, updateDoctor, markLeave, listDoctors, getDoctorLeaves, listAppointments, getDashboard };
