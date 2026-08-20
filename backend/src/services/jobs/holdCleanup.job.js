const { Appointment } = require('../../models');

module.exports = {
  async run() {
    const result = await Appointment.updateMany(
      {
        status: 'HELD',
        holdExpiresAt: { $lte: new Date() },
      },
      { status: 'CANCELLED' }
    );

    if (result.modifiedCount > 0) {
      console.log(`Cleaned up ${result.modifiedCount} expired holds`);
    }
  },
};
