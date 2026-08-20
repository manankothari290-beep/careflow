const mongoose = require('mongoose');

const medicationReminderSchema = new mongoose.Schema({
  prescriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prescription',
    required: true,
  },
  medicationIndex: {
    type: Number,
    required: true,
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  scheduledAt: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'SENT', 'TAKEN', 'MISSED'],
    default: 'PENDING',
  },
}, {
  timestamps: true,
});

medicationReminderSchema.index({ status: 1, scheduledAt: 1 });
medicationReminderSchema.index({ patientId: 1, scheduledAt: 1 });

module.exports = mongoose.model('MedicationReminder', medicationReminderSchema);
