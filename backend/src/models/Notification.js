const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  recipientEmail: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: [
      'BOOKING_CONFIRMATION',
      'APPOINTMENT_REMINDER',
      'CANCELLATION',
      'RESCHEDULE',
      'DOCTOR_LEAVE',
      'MEDICATION_REMINDER',
    ],
    required: true,
  },
  subject: {
    type: String,
    required: true,
  },
  body: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'SENT', 'FAILED'],
    default: 'PENDING',
  },
  attempts: {
    type: Number,
    default: 0,
  },
  maxAttempts: {
    type: Number,
    default: 4,
  },
  lastError: {
    type: String,
  },
  nextRetryAt: {
    type: Date,
    default: Date.now,
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
  },
}, {
  timestamps: true,
});

notificationSchema.index({ status: 1, nextRetryAt: 1 });
notificationSchema.index({ recipientId: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
