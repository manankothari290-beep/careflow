const appointmentService = require('../services/appointment.service');
const llmService = require('../services/llm/llm.service');
const emailService = require('../services/email/email.service');
const calendarService = require('../services/calendar/calendar.service');
const { Doctor } = require('../models');
const apiResponse = require('../utils/apiResponse');

const holdSlot = async (req, res, next) => {
  try {
    const { doctorId, startTime } = req.body;
    const appointment = await appointmentService.holdSlot({
      patientId: req.userId,
      doctorId,
      startTime,
    });
    apiResponse.success(res, { appointment }, 201);
  } catch (err) {
    next(err);
  }
};

const confirm = async (req, res, next) => {
  try {
    const appointment = await appointmentService.confirmAppointment(
      req.params.id || req.body.appointmentId,
      req.userId
    );

    // Asynchronously handle post-confirmation tasks
    // Don't await — never block confirmation
    const enrichedApt = await appointmentService.getById(appointment._id, req.userId, req.user.role);

    // Queue confirmation email
    const doctorName = enrichedApt.doctorId?.userId?.name || 'Doctor';
    const specialty = enrichedApt.doctorId?.specialtyId?.name || '';
    const dateStr = appointment.startTime.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    const timeStr = appointment.startTime.toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit',
    });

    emailService.queueEmail({
      recipientId: req.userId,
      recipientEmail: req.user.email,
      type: 'BOOKING_CONFIRMATION',
      subject: `Appointment confirmed with ${doctorName}`,
      body: emailService.bookingConfirmationEmail({
        patientName: req.user.name,
        doctorName,
        specialty,
        date: dateStr,
        time: timeStr,
      }),
    }).catch(err => console.error('Email queue failed:', err.message));

    // Create calendar events (async, non-blocking)
    calendarService.createEvent(appointment._id, req.userId, {
      doctorName,
      specialty,
      patientName: req.user.name,
      startTime: appointment.startTime.toISOString(),
      endTime: appointment.endTime.toISOString(),
    }).catch(err => console.error('Calendar event failed:', err.message));

    apiResponse.success(res, { appointment: enrichedApt });
  } catch (err) {
    next(err);
  }
};

const submitSymptoms = async (req, res, next) => {
  try {
    const { description, duration, severity, additionalContext } = req.body;
    const symptom = await appointmentService.submitSymptoms(
      req.params.id,
      req.userId,
      { description, duration, severity, additionalContext }
    );

    // Generate pre-visit summary asynchronously
    llmService.generatePreVisitSummary(req.params.id)
      .catch(err => console.error('Pre-visit summary generation failed:', err.message));

    apiResponse.success(res, { symptom });
  } catch (err) {
    next(err);
  }
};

const getPreVisitSummary = async (req, res, next) => {
  try {
    const { PreVisitSummary } = require('../models');
    let summary = await PreVisitSummary.findOne({ appointmentId: req.params.id });

    if (!summary) {
      // Try to generate it
      summary = await llmService.generatePreVisitSummary(req.params.id);
    }

    apiResponse.success(res, { summary });
  } catch (err) {
    next(err);
  }
};

const submitConsultation = async (req, res, next) => {
  try {
    const { notes, medications } = req.body;
    const result = await appointmentService.submitConsultation(
      req.params.id,
      req.userId,
      { notes, medications }
    );

    // Generate post-visit summary asynchronously
    llmService.generatePostVisitSummary(req.params.id)
      .catch(err => console.error('Post-visit summary generation failed:', err.message));

    apiResponse.success(res, result);
  } catch (err) {
    next(err);
  }
};

const getPostVisitSummary = async (req, res, next) => {
  try {
    const { PostVisitSummary } = require('../models');
    let summary = await PostVisitSummary.findOne({ appointmentId: req.params.id });

    if (!summary) {
      summary = await llmService.generatePostVisitSummary(req.params.id);
    }

    apiResponse.success(res, { summary });
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const appointment = await appointmentService.getById(req.params.id, req.userId, req.user.role);
    apiResponse.success(res, { appointment });
  } catch (err) {
    next(err);
  }
};

const list = async (req, res, next) => {
  try {
    const { status, page, limit } = req.query;
    const result = await appointmentService.listForUser(req.userId, req.user.role, {
      status,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
    });
    apiResponse.paginated(res, result.appointments, result.total, parseInt(page) || 1, parseInt(limit) || 20);
  } catch (err) {
    next(err);
  }
};

const getToday = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getTodayForDoctor(req.userId);
    apiResponse.success(res, { appointments });
  } catch (err) {
    next(err);
  }
};

const cancel = async (req, res, next) => {
  try {
    const appointment = await appointmentService.cancel(req.params.id, req.userId, req.user.role);

    // Delete calendar events (async)
    calendarService.deleteEvent(appointment._id, appointment.patientId)
      .catch(err => console.error('Calendar deletion failed:', err.message));

    apiResponse.success(res, { appointment });
  } catch (err) {
    next(err);
  }
};

const reschedule = async (req, res, next) => {
  try {
    const { newStartTime } = req.body;
    const appointment = await appointmentService.reschedule(req.params.id, req.userId, { newStartTime });
    apiResponse.success(res, { appointment });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  holdSlot, confirm, submitSymptoms, getPreVisitSummary,
  submitConsultation, getPostVisitSummary,
  getById, list, getToday, cancel, reschedule,
};
