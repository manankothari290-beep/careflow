const { User, Doctor, Specialty, DoctorWorkingHours, DoctorLeave, Appointment } = require('../models');
const { BadRequestError, NotFoundError } = require('../utils/errors');
const { createAuditLog } = require('../utils/audit');
const emailService = require('./email/email.service');
const calendarService = require('./calendar/calendar.service');

class AdminService {
  /**
   * Create a new doctor account + profile.
   */
  async createDoctor({ email, password, name, phone, specialtyId, experience, bio, slotDuration, workingHours }) {
    // Create user account with DOCTOR role
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new BadRequestError('An account with this email already exists.');
    }

    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash: password,
      name,
      phone,
      role: 'DOCTOR',
    });

    // Validate specialty exists
    const specialty = await Specialty.findById(specialtyId);
    if (!specialty) {
      throw new BadRequestError('Invalid specialty');
    }

    const doctor = await Doctor.create({
      userId: user._id,
      specialtyId,
      experience: experience || 0,
      bio: bio || '',
      slotDuration: slotDuration || 30,
    });

    // Create working hours if provided
    if (workingHours && workingHours.length > 0) {
      const hoursToCreate = workingHours.map(wh => ({
        doctorId: doctor._id,
        dayOfWeek: wh.dayOfWeek,
        startTime: wh.startTime,
        endTime: wh.endTime,
      }));
      await DoctorWorkingHours.insertMany(hoursToCreate);
    }

    return { user, doctor };
  }

  /**
   * Update a doctor's profile.
   */
  async updateDoctor(doctorId, updates) {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) throw new NotFoundError('Doctor not found');

    const allowedFields = ['experience', 'bio', 'slotDuration', 'isActive', 'specialtyId'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        doctor[field] = updates[field];
      }
    }
    await doctor.save();

    // Update working hours if provided
    if (updates.workingHours) {
      await DoctorWorkingHours.deleteMany({ doctorId });
      const hoursToCreate = updates.workingHours.map(wh => ({
        doctorId: doctor._id,
        dayOfWeek: wh.dayOfWeek,
        startTime: wh.startTime,
        endTime: wh.endTime,
      }));
      await DoctorWorkingHours.insertMany(hoursToCreate);
    }

    // Update user name if provided
    if (updates.name) {
      await User.findByIdAndUpdate(doctor.userId, { name: updates.name });
    }

    return doctor;
  }

  /**
   * Mark doctor leave and handle existing appointments.
   */
  async markLeave(doctorId, { date, reason }, adminUserId) {
    const doctor = await Doctor.findById(doctorId).populate('userId', 'name');
    if (!doctor) throw new NotFoundError('Doctor not found');

    const leaveDate = new Date(date);
    leaveDate.setHours(0, 0, 0, 0);
    const leaveEnd = new Date(leaveDate);
    leaveEnd.setHours(23, 59, 59, 999);

    // Check for existing appointments on that day
    const affectedAppointments = await Appointment.find({
      doctorId,
      startTime: { $gte: leaveDate, $lte: leaveEnd },
      status: { $in: ['HELD', 'CONFIRMED'] },
    }).populate('patientId', 'name email');

    // Create the leave record
    try {
      const leave = await DoctorLeave.create({
        doctorId,
        date: leaveDate,
        reason,
        createdBy: adminUserId,
      });

      // Cancel affected appointments
      if (affectedAppointments.length > 0) {
        await Appointment.updateMany(
          {
            _id: { $in: affectedAppointments.map(a => a._id) },
          },
          { status: 'CANCELLED' }
        );

        // Notify affected patients and remove from calendar
        for (const apt of affectedAppointments) {
          if (!apt.patientId) continue;
          
          try {
            const body = emailService.generateEmailHTML({
              title: 'Appointment Cancelled',
              preheader: `Your appointment with ${doctor.userId.name} has been cancelled`,
              bodyContent: `
                <h1>Appointment Cancelled</h1>
                <p>We apologize, but your doctor is unexpectedly unavailable on this date.</p>
                <div class="detail">
                  <div class="detail-row">
                    <span class="detail-label">Doctor</span>
                    <span class="detail-value">${doctor.userId.name}</span>
                  </div>
                  <div class="detail-row">
                    <span class="detail-label">Date</span>
                    <span class="detail-value">${apt.startTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  </div>
                  <div class="detail-row">
                    <span class="detail-label">Time</span>
                    <span class="detail-value">${apt.startTime.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                  </div>
                </div>
                <p>Please log in to reschedule your appointment.</p>`,
            });

            await emailService.queueEmail({
              recipientId: apt.patientId._id,
              recipientEmail: apt.patientId.email,
              type: 'CANCELLATION',
              subject: `Appointment Cancelled - ${doctor.userId.name}`,
              body,
            });

            calendarService.deleteEvent(apt._id, apt.patientId._id).catch(e => console.error('Calendar delete error:', e));
          } catch (err) {
            console.error('Failed to queue cancellation email for leave:', err.message);
          }
        }
      }

      await createAuditLog(adminUserId, 'DOCTOR_LEAVE_CREATED', 'DoctorLeave', leave._id, {
        doctorId,
        date: leaveDate,
        affectedAppointments: affectedAppointments.length,
      });

      return { leave, affectedAppointments };
    } catch (err) {
      if (err.code === 11000) {
        throw new BadRequestError('Leave already exists for this date.');
      }
      throw err;
    }
  }

  /**
   * Get all doctors for admin view.
   */
  async listDoctors({ page = 1, limit = 20 }) {
    const [doctors, total] = await Promise.all([
      Doctor.find()
        .populate('userId', 'name email phone')
        .populate('specialtyId', 'name')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Doctor.countDocuments(),
    ]);

    return { doctors, total };
  }

  /**
   * Get leaves for a doctor.
   */
  async getDoctorLeaves(doctorId) {
    return DoctorLeave.find({ doctorId, date: { $gte: new Date() } })
      .sort({ date: 1 })
      .lean();
  }

  /**
   * Get all appointments (admin view).
   */
  async listAllAppointments({ status, date, page = 1, limit = 20 }) {
    const query = {};
    if (status) query.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextDay = new Date(d);
      nextDay.setDate(nextDay.getDate() + 1);
      query.startTime = { $gte: d, $lt: nextDay };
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
        .populate('patientId', 'name email')
        .sort({ startTime: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(query),
    ]);

    return { appointments, total };
  }

  /**
   * Dashboard stats for admin.
   */
  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalDoctors,
      activeDoctors,
      totalPatients,
      todayAppointments,
      totalAppointments,
    ] = await Promise.all([
      Doctor.countDocuments(),
      Doctor.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'PATIENT' }),
      Appointment.countDocuments({
        startTime: { $gte: today, $lt: tomorrow },
        status: { $in: ['CONFIRMED', 'COMPLETED'] },
      }),
      Appointment.countDocuments({ status: { $ne: 'CANCELLED' } }),
    ]);

    return {
      totalDoctors,
      activeDoctors,
      totalPatients,
      todayAppointments,
      totalAppointments,
    };
  }
}

module.exports = new AdminService();
