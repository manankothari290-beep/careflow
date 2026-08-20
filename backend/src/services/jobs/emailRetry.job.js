const emailRetryService = require('../email/retry.service');

module.exports = {
  async run() {
    const processed = await emailRetryService.processQueue();
    if (processed > 0) {
      console.log(`Processed ${processed} email notifications`);
    }
  },
};
