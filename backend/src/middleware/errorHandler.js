const { AppError } = require('../utils/errors');
const apiResponse = require('../utils/apiResponse');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return apiResponse.error(res, messages.join('. '), 400, 'VALIDATION_ERROR');
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const message = field === 'email'
      ? 'An account with this email already exists.'
      : 'This record already exists.';
    return apiResponse.error(res, message, 409, 'DUPLICATE_ERROR');
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    return apiResponse.error(res, 'Invalid identifier provided.', 400, 'INVALID_ID');
  }

  // Custom operational errors
  if (err instanceof AppError) {
    return apiResponse.error(res, err.message, err.statusCode, err.code);
  }

  // Unknown errors - never expose stack traces
  console.error('Unhandled error:', err);
  return apiResponse.error(res, 'Something went wrong. Please try again.', 500, 'INTERNAL_ERROR');
};

module.exports = errorHandler;
