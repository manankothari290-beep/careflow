const { Appointment, Doctor, User } = require('../../models');
const emailService = require('../email/email.service');

module.exports = {
  async run() {
    // Find appointments starting in the next 24 hours that haven't been reminded
    const now = new Date();
    const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const twentyThreeHoursFromNow = new Date(now.getTime() + 23 * 60 * 60 * 1000);

    const appointments = await Appointment.find({
      status: 'CONFIRMED',
      startTime: { $gte: twentyThreeHoursFromNow, $lte: twentyFourHoursFromNow },
    })
      .populate('patientId', 'name email')
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'specialtyId', select: 'name' },
        ],
      });

    for (const apt of appointments) {
      try {
        const dateStr = apt.startTime.toLocaleDateString('en-US', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
        });
        const timeStr = apt.startTime.toLocaleTimeString('en-US', {
          hour: 'numeric', minute: '2-digit',
        });

        const body = emailService.generateEmailHTML({
          title: 'Appointment Reminder',
          preheader: `Your appointment is tomorrow`,
          bodyContent: `
            <h1>Appointment tomorrow</h1>
            <p>This is a reminder about your upcoming appointment.</p>
            <div class="detail">
              <div class="detail-row">
                <span class="detail-label">Doctor</span>
                <span class="detail-value">${apt.doctorId.userId.name}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Date</span>
                <span class="detail-value">${dateStr}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Time</span>
                <span class="detail-value">${timeStr}</span>
              </div>
            </div>`,
        });

        await emailService.queueEmail({
          recipientId: apt.patientId._id,
          recipientEmail: apt.patientId.email,
          type: 'APPOINTMENT_REMINDER',
          subject: `Reminder: Appointment tomorrow with ${apt.doctorId.userId.name}`,
          body,
        });
      } catch (err) {
        console.error(`Appointment reminder failed for ${apt._id}:`, err.message);
      }
    }
  },
};
