const doctorService = require('../services/doctor.service');
const apiResponse = require('../utils/apiResponse');

const list = async (req, res, next) => {
  try {
    const { specialty, search, page, limit } = req.query;
    const result = await doctorService.list({
      specialty,
      search,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
    });
    apiResponse.paginated(res, result.doctors, result.total, parseInt(page) || 1, parseInt(limit) || 10);
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const doctor = await doctorService.getById(req.params.id);
    apiResponse.success(res, doctor);
  } catch (err) {
    next(err);
  }
};

const getAvailability = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) {
      return apiResponse.error(res, 'Date parameter is required.', 400, 'BAD_REQUEST');
    }
    const slots = await doctorService.getAvailability(req.params.id, date);
    apiResponse.success(res, { slots });
  } catch (err) {
    next(err);
  }
};

const getSpecialties = async (req, res, next) => {
  try {
    const specialties = await doctorService.getSpecialties();
    apiResponse.success(res, { specialties });
  } catch (err) {
    next(err);
  }
};

module.exports = { list, getById, getAvailability, getSpecialties };
