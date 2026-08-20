const { AuditLog } = require('../models');

const createAuditLog = async (userId, action, entityType, entityId, metadata = {}, ipAddress = '') => {
  try {
    await AuditLog.create({
      userId,
      action,
      entityType,
      entityId,
      metadata,
      ipAddress,
    });
  } catch (err) {
    console.error('Audit log creation failed:', err.message);
    // Never block the main flow for audit logging
  }
};

module.exports = { createAuditLog };
