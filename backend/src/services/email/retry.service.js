const { Notification } = require('../../models');
const emailService = require('./email.service');

/**
 * Retry intervals in milliseconds (exponential backoff):
 * Attempt 1: immediate
 * Attempt 2: 1 minute
 * Attempt 3: 5 minutes
 * Attempt 4: 15 minutes
 */
const RETRY_INTERVALS = [0, 60000, 300000, 900000];

class EmailRetryService {
  /**
   * Process pending and failed notifications that are ready for retry.
   */
  async processQueue() {
    const notifications = await Notification.find({
      status: { $in: ['PENDING', 'FAILED'] },
      nextRetryAt: { $lte: new Date() },
      $expr: { $lt: ['$attempts', '$maxAttempts'] },
    })
      .sort({ nextRetryAt: 1 })
      .limit(10);

    for (const notification of notifications) {
      await this.processNotification(notification);
    }

    return notifications.length;
  }

  async processNotification(notification) {
    try {
      notification.attempts += 1;
      await emailService.sendEmail(notification);

      notification.status = 'SENT';
      notification.lastError = null;
      await notification.save();
    } catch (err) {
      notification.lastError = err.message;

      if (notification.attempts >= notification.maxAttempts) {
        notification.status = 'FAILED';
      } else {
        const retryIndex = Math.min(notification.attempts, RETRY_INTERVALS.length - 1);
        notification.nextRetryAt = new Date(Date.now() + RETRY_INTERVALS[retryIndex]);
      }

      await notification.save();
      console.error(`Email delivery failed for ${notification._id}:`, err.message);
    }
  }
}

module.exports = new EmailRetryService();
