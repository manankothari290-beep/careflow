const calendarService = require('../services/calendar/calendar.service');
const apiResponse = require('../utils/apiResponse');
const env = require('../config/env');

const connect = async (req, res, next) => {
  try {
    const authUrl = calendarService.getAuthUrl(req.userId);
    if (!authUrl) {
      return apiResponse.error(res, 'Google Calendar integration is not configured.', 400, 'CALENDAR_NOT_CONFIGURED');
    }
    apiResponse.success(res, { authUrl });
  } catch (err) {
    next(err);
  }
};

const callback = async (req, res, next) => {
  try {
    const { code, state } = req.query;
    const userId = state;
    await calendarService.handleCallback(code, userId);
    // Redirect back to frontend dashboard
    res.redirect(`${env.FRONTEND_URL}/dashboard?calendar=connected`);
  } catch (err) {
    res.redirect(`${env.FRONTEND_URL}/dashboard?calendar=error`);
  }
};

module.exports = { connect, callback };
