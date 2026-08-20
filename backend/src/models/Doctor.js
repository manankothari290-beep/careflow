const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  specialtyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Specialty',
    required: true,
  },
  experience: {
    type: Number,
    required: true,
    min: 0,
  },
  bio: {
    type: String,
    trim: true,
  },
  slotDuration: {
    type: Number,
    required: true,
    default: 30,
    min: 10,
    max: 120,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

doctorSchema.index({ specialtyId: 1 });
doctorSchema.index({ isActive: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
