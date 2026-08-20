const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['HELD', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'],
    required: true,
    default: 'HELD',
  },
  type: {
    type: String,
    enum: ['IN_PERSON', 'VIDEO'],
    default: 'IN_PERSON',
  },
  holdExpiresAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Critical: compound unique index for double-booking prevention
// Only enforced for active appointments (HELD or CONFIRMED)
appointmentSchema.index(
  { doctorId: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['HELD', 'CONFIRMED'] },
    },
  }
);

appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ doctorId: 1, status: 1, startTime: 1 });
appointmentSchema.index({ status: 1, holdExpiresAt: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
