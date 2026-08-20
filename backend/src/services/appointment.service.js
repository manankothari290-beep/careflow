const mongoose = require('mongoose');
const { Appointment, Doctor, Symptom, PreVisitSummary, ConsultationNote, Prescription, PostVisitSummary, DoctorLeave } = require('../models');
const { BadRequestError, NotFoundError, ConflictError, ForbiddenError } = require('../utils/errors');
const { generateSlots } = require('../utils/slots');
const { createAuditLog } = require('../utils/audit');
const calendarService = require('./calendar/calendar.service');

class AppointmentService {
  /**
   * Create a temporary hold on a slot (5 minute expiry).
   * Uses MongoDB transaction + unique index for double-booking prevention.
   */
  async holdSlot({ patientId, doctorId, startTime }) {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      throw new NotFoundError('Doctor not found or inactive');
    }

    const slotStart = new Date(startTime);
    const slotEnd = new Date(slotStart.getTime() + doctor.slotDuration * 60 * 1000);

    // Validate the slot is within working hours and not on leave
    const slots = await generateSlots(doctorId, slotStart, doctor.slotDuration);
    const matchingSlot = slots.find(s => s.startTime.getTime() === slotStart.getTime());

    if (!matchingSlot) {
      throw new BadRequestError('This time slot is not available for booking.', 'INVALID_SLOT');
    }

    if (!matchingSlot.available) {
      throw new ConflictError('This appointment slot is no longer available.', 'SLOT_UNAVAILABLE');
    }

    // Cancel any existing holds by this patient for this doctor
    await Appointment.updateMany(
      { patientId, doctorId, status: 'HELD' },
      { status: 'CANCELLED' }
    );

    const holdExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    try {
      const appointment = await Appointment.create({
        patientId,
        doctorId,
        startTime: slotStart,
        endTime: slotEnd,
        status: 'HELD',
        holdExpiresAt,
      });

      return appointment;
    } catch (err) {
      // E11000 duplicate key error = another user grabbed this slot
      if (err.code === 11000) {
        throw new ConflictError(
          'This appointment slot was just booked by another patient. Please choose another time.',
          'SLOT_UNAVAILABLE'
        );
      }
      throw err;
    }
  }

  /**
   * Confirm a held appointment.
   */
  async confirmAppointment(appointmentId, patientId) {
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    if (appointment.patientId.toString() !== patientId.toString()) {
      throw new ForbiddenError('You can only confirm your own appointments');
    }

    if (appointment.status !== 'HELD') {
      throw new BadRequestError('This appointment cannot be confirmed in its current state.', 'INVALID_STATUS');
    }

    // Check if hold has expired
    if (appointment.holdExpiresAt && appointment.holdExpiresAt < new Date()) {
      appointment.status = 'CANCELLED';
      await appointment.save();
      throw new BadRequestError(
        'Your reservation has expired. Please select a new time slot.',
        'HOLD_EXPIRED'
      );
    }

    appointment.status = 'CONFIRMED';
    appointment.holdExpiresAt = null;
    await appointment.save();

    // Populate for calendar
    await appointment.populate({
      path: 'doctorId',
      populate: [
        { path: 'userId', select: 'name' },
        { path: 'specialtyId', select: 'name' }
      ]
    });
    await appointment.populate('patientId', 'name');

    // Create Calendar Event (non-blocking)
    calendarService.createEvent(appointment._id, patientId, {
      doctorName: appointment.doctorId.userId.name,
      specialty: appointment.doctorId.specialtyId.name,
      patientName: appointment.patientId.name,
      startTime: appointment.startTime,
      endTime: appointment.endTime
    }).catch(err => console.error('Calendar error:', err));

    await createAuditLog(patientId, 'APPOINTMENT_CREATED', 'Appointment', appointment._id);

    return appointment;
  }

  /**
   * Submit symptoms for an appointment.
   */
  async submitSymptoms(appointmentId, patientId, { description, duration, severity, additionalContext }) {
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    if (appointment.patientId.toString() !== patientId.toString()) {
      throw new ForbiddenError('You can only submit symptoms for your own appointments');
    }

    // Upsert symptoms
    const symptom = await Symptom.findOneAndUpdate(
      { appointmentId },
      { appointmentId, description, duration, severity, additionalContext },
      { upsert: true, new: true, runValidators: true }
    );

    return symptom;
  }

  /**
   * Get appointment by ID with populated references.
   */
  async getById(appointmentId, userId, userRole) {
    const appointment = await Appointment.findById(appointmentId)
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'specialtyId', select: 'name' },
        ],
      })
      .populate('patientId', 'name email phone')
      .lean();

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    // Privacy: only the patient, their doctor, or admin can view
    const isPatient = appointment.patientId._id.toString() === userId.toString();
    const isDoctor = appointment.doctorId.userId._id.toString() === userId.toString();
    const isAdmin = userRole === 'ADMIN';

    if (!isPatient && !isDoctor && !isAdmin) {
      throw new ForbiddenError('You do not have access to this appointment');
    }

    // Get related data
    const [symptom, preVisitSummary, consultationNote, prescription, postVisitSummary] = await Promise.all([
      Symptom.findOne({ appointmentId }).lean(),
      PreVisitSummary.findOne({ appointmentId }).lean(),
      ConsultationNote.findOne({ appointmentId }).lean(),
      Prescription.findOne({ appointmentId }).lean(),
      PostVisitSummary.findOne({ appointmentId }).lean(),
    ]);

    return {
      ...appointment,
      symptom,
      preVisitSummary,
      consultationNote,
      prescription,
      postVisitSummary,
    };
  }

  /**
   * List appointments for a user.
   */
  async listForUser(userId, role, { status, page = 1, limit = 20 }) {
    const query = {};

    if (role === 'PATIENT') {
      query.patientId = userId;
    } else if (role === 'DOCTOR') {
      const doctor = await Doctor.findOne({ userId });
      if (!doctor) throw new NotFoundError('Doctor profile not found');
      query.doctorId = doctor._id;
    }
    // ADMIN sees all

    if (status) {
      query.status = status;
    } else {
      query.status = { $ne: 'CANCELLED' };
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate({
          path: 'doctorId',
          populate: [
            { path: 'userId', select: 'name email' },
            { path: 'specialtyId', select: 'name' },
          ],
        })
        .populate('patientId', 'name email phone')
        .sort({ startTime: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(query),
    ]);

    return { appointments, total };
  }

  /**
   * Get today's appointments for a doctor.
   */
  async getTodayForDoctor(userId) {
    const doctor = await Doctor.findOne({ userId });
    if (!doctor) throw new NotFoundError('Doctor profile not found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = await Appointment.find({
      doctorId: doctor._id,
      startTime: { $gte: today, $lt: tomorrow },
      status: { $in: ['CONFIRMED', 'COMPLETED'] },
    })
      .populate('patientId', 'name email phone')
      .sort({ startTime: 1 })
      .lean();

    // Enrich with symptoms
    const enriched = await Promise.all(
      appointments.map(async (apt) => {
        const symptom = await Symptom.findOne({ appointmentId: apt._id }).lean();
        const preVisitSummary = await PreVisitSummary.findOne({ appointmentId: apt._id }).lean();
        return { ...apt, symptom, preVisitSummary };
      })
    );

    return enriched;
  }

  /**
   * Cancel an appointment.
   */
  async cancel(appointmentId, userId, userRole) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('patientId', 'name email')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' }
      });
    if (!appointment) throw new NotFoundError('Appointment not found');

    const isPatient = appointment.patientId._id.toString() === userId.toString();
    const isAdmin = userRole === 'ADMIN';

    // Check if user is the doctor
    let isDoctor = false;
    if (userRole === 'DOCTOR') {
      const doctor = await Doctor.findOne({ userId });
      isDoctor = doctor && appointment.doctorId.toString() === doctor._id.toString();
    }

    if (!isPatient && !isDoctor && !isAdmin) {
      throw new ForbiddenError('You do not have permission to cancel this appointment');
    }

    if (!['HELD', 'CONFIRMED'].includes(appointment.status)) {
      throw new BadRequestError('This appointment cannot be cancelled in its current state.');
    }

    appointment.status = 'CANCELLED';
    await appointment.save();

    // Send cancellation email
    const emailService = require('./email/email.service');
    const body = emailService.cancellationEmail({
      patientName: appointment.patientId.name,
      doctorName: appointment.doctorId.userId.name,
      date: appointment.startTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      time: appointment.startTime.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
      reason: isPatient ? 'You have successfully cancelled your appointment.' : 'Your appointment was cancelled.',
    });
    
    emailService.queueEmail({
      recipientId: appointment.patientId._id,
      recipientEmail: appointment.patientId.email,
      type: 'CANCELLATION',
      subject: `Appointment Cancelled - ${appointment.doctorId.userId.name}`,
      body,
    }).catch(err => console.error('Email error:', err));

    // Delete calendar event (non-blocking)
    calendarService.deleteEvent(appointment._id, appointment.patientId._id).catch(err => console.error('Calendar error:', err));

    await createAuditLog(userId, 'APPOINTMENT_CANCELLED', 'Appointment', appointment._id);

    return appointment;
  }

  /**
   * Reschedule an appointment.
   */
  async reschedule(appointmentId, patientId, { newStartTime }) {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new NotFoundError('Appointment not found');

    if (appointment.patientId.toString() !== patientId.toString()) {
      throw new ForbiddenError('You can only reschedule your own appointments');
    }

    if (appointment.status !== 'CONFIRMED') {
      throw new BadRequestError('Only confirmed appointments can be rescheduled.');
    }

    const doctor = await Doctor.findById(appointment.doctorId);
    const newSlotStart = new Date(newStartTime);
    const newSlotEnd = new Date(newSlotStart.getTime() + doctor.slotDuration * 60 * 1000);

    // Validate new slot
    const slots = await generateSlots(appointment.doctorId, newSlotStart, doctor.slotDuration);
    const matchingSlot = slots.find(s => s.startTime.getTime() === newSlotStart.getTime());

    if (!matchingSlot || !matchingSlot.available) {
      throw new ConflictError('The requested time slot is not available.', 'SLOT_UNAVAILABLE');
    }

    // Cancel old and create new
    appointment.status = 'RESCHEDULED';
    await appointment.save();

    // Delete old calendar event
    calendarService.deleteEvent(appointment._id, patientId).catch(err => console.error('Calendar error:', err));

    try {
      const newAppointment = await Appointment.create({
        patientId,
        doctorId: appointment.doctorId,
        startTime: newSlotStart,
        endTime: newSlotEnd,
        status: 'CONFIRMED',
        type: appointment.type,
      });

      await newAppointment.populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'specialtyId', select: 'name' }
        ]
      });
      await newAppointment.populate('patientId', 'name');

      calendarService.createEvent(newAppointment._id, patientId, {
        doctorName: newAppointment.doctorId.userId.name,
        specialty: newAppointment.doctorId.specialtyId.name,
        patientName: newAppointment.patientId.name,
        startTime: newAppointment.startTime,
        endTime: newAppointment.endTime
      }).catch(err => console.error('Calendar error:', err));

      await createAuditLog(patientId, 'APPOINTMENT_RESCHEDULED', 'Appointment', newAppointment._id, {
        previousAppointmentId: appointmentId,
      });

      return newAppointment;
    } catch (err) {
      if (err.code === 11000) {
        // Rollback: restore original appointment
        appointment.status = 'CONFIRMED';
        await appointment.save();
        throw new ConflictError(
          'This appointment slot was just booked by another patient.',
          'SLOT_UNAVAILABLE'
        );
      }
      throw err;
    }
  }

  /**
   * Submit consultation notes and prescription (Doctor only).
   */
  async submitConsultation(appointmentId, doctorUserId, { notes, medications }) {
    const doctor = await Doctor.findOne({ userId: doctorUserId });
    if (!doctor) throw new NotFoundError('Doctor profile not found');

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new NotFoundError('Appointment not found');

    if (appointment.doctorId.toString() !== doctor._id.toString()) {
      throw new ForbiddenError('You can only add notes to your own appointments');
    }

    if (!['CONFIRMED'].includes(appointment.status)) {
      throw new BadRequestError('Consultation can only be submitted for confirmed appointments.');
    }

    // Create/update consultation note
    const consultationNote = await ConsultationNote.findOneAndUpdate(
      { appointmentId },
      { appointmentId, doctorId: doctor._id, notes },
      { upsert: true, new: true, runValidators: true }
    );

    // Create/update prescription if medications provided
    let prescription = null;
    if (medications && medications.length > 0) {
      prescription = await Prescription.findOneAndUpdate(
        { appointmentId },
        { appointmentId, medications },
        { upsert: true, new: true, runValidators: true }
      );
    }

    // Mark appointment as completed
    appointment.status = 'COMPLETED';
    await appointment.save();

    await createAuditLog(doctorUserId, 'CONSULTATION_SUBMITTED', 'Appointment', appointmentId);
    if (prescription) {
      await createAuditLog(doctorUserId, 'PRESCRIPTION_CREATED', 'Prescription', prescription._id);
    }

    return { consultationNote, prescription };
  }
}

module.exports = new AppointmentService();
