const { google } = require('googleapis');
const env = require('../../config/env');
const { OAuthAccount, CalendarEvent } = require('../../models');

class CalendarService {
  constructor() {
    this.oauth2Client = null;
    if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
      this.oauth2Client = new google.auth.OAuth2(
        env.GOOGLE_CLIENT_ID,
        env.GOOGLE_CLIENT_SECRET,
        env.GOOGLE_REDIRECT_URI
      );
    }
  }

  /**
   * Generate OAuth authorization URL.
   */
  getAuthUrl(userId) {
    if (!this.oauth2Client) return null;

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar'],
      state: userId.toString(),
      prompt: 'consent',
    });
  }

  /**
   * Handle OAuth callback — exchange code for tokens.
   */
  async handleCallback(code, userId) {
    if (!this.oauth2Client) return null;

    const { tokens } = await this.oauth2Client.getToken(code);

    await OAuthAccount.findOneAndUpdate(
      { userId, provider: 'google' },
      {
        userId,
        provider: 'google',
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || undefined,
        expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      },
      { upsert: true, new: true }
    );

    return tokens;
  }

  /**
   * Create a calendar event for an appointment.
   */
  async createEvent(appointmentId, userId, eventDetails) {
    const oauthAccount = await OAuthAccount.findOne({ userId, provider: 'google' });

    if (!oauthAccount || !this.oauth2Client) {
      // Calendar not connected — create pending record
      await CalendarEvent.create({
        appointmentId,
        userId,
        status: 'PENDING',
      });
      return null;
    }

    try {
      this.oauth2Client.setCredentials({
        access_token: oauthAccount.accessToken,
        refresh_token: oauthAccount.refreshToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const event = {
        summary: `Healthcare Appointment - ${eventDetails.doctorName}`,
        description: `Doctor: ${eventDetails.doctorName}\nSpecialty: ${eventDetails.specialty}\nPatient: ${eventDetails.patientName}`,
        start: {
          dateTime: eventDetails.startTime,
          timeZone: eventDetails.timeZone || 'Asia/Kolkata',
        },
        end: {
          dateTime: eventDetails.endTime,
          timeZone: eventDetails.timeZone || 'Asia/Kolkata',
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 },
            { method: 'email', minutes: 60 },
          ],
        },
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        resource: event,
      });

      await CalendarEvent.findOneAndUpdate(
        { appointmentId, userId },
        {
          appointmentId,
          userId,
          googleEventId: response.data.id,
          calendarId: 'primary',
          status: 'CREATED',
        },
        { upsert: true, new: true }
      );

      return response.data;
    } catch (err) {
      console.error('Calendar event creation failed:', err.message);
      await CalendarEvent.findOneAndUpdate(
        { appointmentId, userId },
        { status: 'FAILED' },
        { upsert: true }
      );
      return null;
    }
  }

  /**
   * Delete a calendar event.
   */
  async deleteEvent(appointmentId, userId) {
    const calendarEvent = await CalendarEvent.findOne({ appointmentId, userId });
    if (!calendarEvent || !calendarEvent.googleEventId) return;

    const oauthAccount = await OAuthAccount.findOne({ userId, provider: 'google' });
    if (!oauthAccount || !this.oauth2Client) return;

    try {
      this.oauth2Client.setCredentials({
        access_token: oauthAccount.accessToken,
        refresh_token: oauthAccount.refreshToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      await calendar.events.delete({
        calendarId: calendarEvent.calendarId || 'primary',
        eventId: calendarEvent.googleEventId,
      });

      calendarEvent.status = 'DELETED';
      await calendarEvent.save();
    } catch (err) {
      console.error('Calendar event deletion failed:', err.message);
      // Don't block cancellation because of calendar failure
    }
  }
}

module.exports = new CalendarService();
