const { ForbiddenError } = require('../utils/errors');

/**
 * Role guard middleware factory.
 * Usage: roleGuard('ADMIN') or roleGuard('DOCTOR', 'ADMIN')
 */
const roleGuard = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ForbiddenError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to access this resource'));
    }

    next();
  };
};

module.exports = roleGuard;
