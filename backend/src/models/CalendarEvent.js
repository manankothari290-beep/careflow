const mongoose = require('mongoose');

const calendarEventSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  googleEventId: {
    type: String,
  },
  calendarId: {
    type: String,
    default: 'primary',
  },
  status: {
    type: String,
    enum: ['PENDING', 'CREATED', 'UPDATED', 'DELETED', 'FAILED'],
    default: 'PENDING',
  },
}, {
  timestamps: true,
});

calendarEventSchema.index({ appointmentId: 1, userId: 1 });

module.exports = mongoose.model('CalendarEvent', calendarEventSchema);
