const mongoose = require('mongoose');

const preVisitSummarySchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
    unique: true,
  },
  urgency: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH'],
  },
  chiefComplaint: {
    type: String,
  },
  suggestedQuestions: [{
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

module.exports = mongoose.model('PreVisitSummary', preVisitSummarySchema);
