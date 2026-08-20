const mongoose = require('mongoose');

const symptomSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  duration: {
    type: String,
    trim: true,
  },
  severity: {
    type: String,
    enum: ['MILD', 'MODERATE', 'SEVERE'],
  },
  additionalContext: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

symptomSchema.index({ appointmentId: 1 });

module.exports = mongoose.model('Symptom', symptomSchema);
