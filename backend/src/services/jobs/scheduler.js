const cron = require('node-cron');
const holdCleanup = require('./holdCleanup.job');
const emailRetry = require('./emailRetry.job');
const medicationReminder = require('./medicationReminder.job');
const appointmentReminder = require('./appointmentReminder.job');

function startScheduler() {
  console.log('Starting background job scheduler...');

  // Every minute: clean up expired holds
  cron.schedule('* * * * *', async () => {
    try {
      await holdCleanup.run();
    } catch (err) {
      console.error('Hold cleanup job failed:', err.message);
    }
  });

  // Every minute: process email retry queue
  cron.schedule('* * * * *', async () => {
    try {
      await emailRetry.run();
    } catch (err) {
      console.error('Email retry job failed:', err.message);
    }
  });

  // Every 5 minutes: check medication reminders
  cron.schedule('*/5 * * * *', async () => {
    try {
      await medicationReminder.run();
    } catch (err) {
      console.error('Medication reminder job failed:', err.message);
    }
  });

  // Every 30 minutes: send appointment reminders (24h before)
  cron.schedule('*/30 * * * *', async () => {
    try {
      await appointmentReminder.run();
    } catch (err) {
      console.error('Appointment reminder job failed:', err.message);
    }
  });

  console.log('Background jobs scheduled.');
}

module.exports = { startScheduler };
