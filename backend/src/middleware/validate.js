const { BadRequestError } = require('../utils/errors');

/**
 * Simple request validation middleware factory.
 * Validates that required fields exist in req.body.
 */
const validate = (requiredFields) => {
  return (req, res, next) => {
    const missing = requiredFields.filter(field => {
      const value = req.body[field];
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      return next(
        new BadRequestError(`Missing required fields: ${missing.join(', ')}`)
      );
    }

    next();
  };
};

module.exports = validate;
