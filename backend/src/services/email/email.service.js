const nodemailer = require('nodemailer');
const env = require('../../config/env');
const { Notification } = require('../../models');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initTransporter();
  }

  initTransporter() {
    if (env.SMTP_HOST && env.SMTP_USER) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }
  }

  /**
   * Queue an email notification for async delivery.
   */
  async queueEmail({ recipientId, recipientEmail, type, subject, body, payload }) {
    return Notification.create({
      recipientId,
      recipientEmail,
      type,
      subject,
      body,
      payload,
      status: 'PENDING',
      nextRetryAt: new Date(),
    });
  }

  /**
   * Send an email. Used by the retry service.
   */
  async sendEmail(notification) {
    if (!this.transporter) {
      // Dev mode: log to console
      console.log(`[EMAIL] To: ${notification.recipientEmail}`);
      console.log(`[EMAIL] Subject: ${notification.subject}`);
      console.log(`[EMAIL] Body: ${notification.body.substring(0, 200)}...`);
      return true;
    }

    await this.transporter.sendMail({
      from: `"CareFlow" <${env.EMAIL_FROM}>`,
      to: notification.recipientEmail,
      subject: notification.subject,
      html: notification.body,
    });

    return true;
  }

  /**
   * Generate premium HTML email template.
   */
  generateEmailHTML({ title, preheader, bodyContent }) {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f5f5f7; font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif; }
    .container { max-width: 560px; margin: 0 auto; padding: 40px 20px; }
    .card { background: #ffffff; border-radius: 12px; padding: 40px; border: 1px solid #d2d2d7; }
    .logo { font-size: 20px; font-weight: 600; color: #1d1d1f; letter-spacing: -0.3px; margin-bottom: 32px; }
    h1 { font-size: 24px; font-weight: 600; color: #1d1d1f; margin: 0 0 8px 0; letter-spacing: -0.3px; }
    p { font-size: 16px; line-height: 1.5; color: #6e6e73; margin: 0 0 16px 0; }
    .detail { background: #f5f5f7; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .detail-label { font-size: 14px; color: #6e6e73; }
    .detail-value { font-size: 14px; color: #1d1d1f; font-weight: 500; }
    .button { display: inline-block; background: #0071e3; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 15px; font-weight: 500; margin-top: 16px; }
    .footer { text-align: center; margin-top: 24px; font-size: 13px; color: #6e6e73; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="logo">CareFlow</div>
      ${bodyContent}
    </div>
    <div class="footer">
      <p>CareFlow — Healthcare, thoughtfully scheduled.</p>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Generate booking confirmation email.
   */
  bookingConfirmationEmail({ patientName, doctorName, specialty, date, time }) {
    const bodyContent = `
      <h1>You're all set.</h1>
      <p>Your appointment has been confirmed.</p>
      <div class="detail">
        <div class="detail-row">
          <span class="detail-label">Doctor</span>
          <span class="detail-value">${doctorName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Specialty</span>
          <span class="detail-value">${specialty}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date</span>
          <span class="detail-value">${date}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Time</span>
          <span class="detail-value">${time}</span>
        </div>
      </div>
      <p>We'll send you a reminder before your appointment.</p>`;

    return this.generateEmailHTML({
      title: 'Appointment Confirmed',
      preheader: `Your appointment with ${doctorName} is confirmed.`,
      bodyContent,
    });
  }

  /**
   * Generate cancellation email.
   */
  cancellationEmail({ patientName, doctorName, date, time, reason }) {
    const bodyContent = `
      <h1>Appointment cancelled.</h1>
      <p>${reason || 'Your appointment has been cancelled.'}</p>
      <div class="detail">
        <div class="detail-row">
          <span class="detail-label">Doctor</span>
          <span class="detail-value">${doctorName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date</span>
          <span class="detail-value">${date}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Time</span>
          <span class="detail-value">${time}</span>
        </div>
      </div>
      <p>You can book a new appointment at any time.</p>`;

    return this.generateEmailHTML({
      title: 'Appointment Cancelled',
      preheader: `Your appointment with ${doctorName} has been cancelled.`,
      bodyContent,
    });
  }
}

module.exports = new EmailService();
