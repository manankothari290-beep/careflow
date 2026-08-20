const authService = require('../services/auth.service');
const apiResponse = require('../utils/apiResponse');

const register = async (req, res, next) => {
  try {
    const { email, password, name, phone } = req.body;
    const result = await authService.register({ email, password, name, phone });
    apiResponse.success(res, result, 201);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    apiResponse.success(res, result);
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshToken(refreshToken);
    apiResponse.success(res, result);
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    apiResponse.success(res, { user: req.user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, me };
