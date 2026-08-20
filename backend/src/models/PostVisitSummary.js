const mongoose = require('mongoose');

const postVisitSummarySchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
    unique: true,
  },
  discussed: {
    type: String,
  },
  medicationSchedule: [{
    medication: String,
    schedule: String,
  }],
  followUpInstructions: {
    type: String,
  },
  nextSteps: [{
    type: String,
  }],
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED'],
    default: 'PENDING',
  },
  rawResponse: {
    type: String,
  },
  error: {
    type: String,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('PostVisitSummary', postVisitSummarySchema);
