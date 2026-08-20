const { MedicationReminder, Notification, Prescription, User } = require('../../models');
const emailService = require('../email/email.service');

module.exports = {
  async run() {
    const now = new Date();
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

    const reminders = await MedicationReminder.find({
      status: 'PENDING',
      scheduledAt: { $lte: fiveMinutesFromNow },
    }).limit(20);

    for (const reminder of reminders) {
      try {
        const prescription = await Prescription.findById(reminder.prescriptionId);
        const patient = await User.findById(reminder.patientId);

        if (!prescription || !patient) continue;

        const medication = prescription.medications[reminder.medicationIndex];
        if (!medication) continue;

        const body = emailService.generateEmailHTML({
          title: 'Medication Reminder',
          preheader: `Time to take ${medication.name}`,
          bodyContent: `
            <h1>Medication reminder</h1>
            <p>It's time to take your medication.</p>
            <div class="detail">
              <div class="detail-row">
                <span class="detail-label">Medication</span>
                <span class="detail-value">${medication.name}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Dosage</span>
                <span class="detail-value">${medication.dosage}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Instructions</span>
                <span class="detail-value">${medication.instructions || 'As prescribed'}</span>
              </div>
            </div>`,
        });

        await emailService.queueEmail({
          recipientId: reminder.patientId,
          recipientEmail: patient.email,
          type: 'MEDICATION_REMINDER',
          subject: `Medication reminder: ${medication.name}`,
          body,
        });

        reminder.status = 'SENT';
        await reminder.save();
      } catch (err) {
        console.error(`Medication reminder failed for ${reminder._id}:`, err.message);
      }
    }
  },
};
