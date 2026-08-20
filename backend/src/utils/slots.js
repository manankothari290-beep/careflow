/**
 * Generate available time slots for a doctor on a given date.
 * Takes working hours, existing appointments, leaves, and slot duration into account.
 */

const { DoctorWorkingHours, DoctorLeave, Appointment } = require('../models');

/**
 * Parse a time string like "09:00" into minutes since midnight.
 */
function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight back to "HH:MM" string.
 */
function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Generate slots for a doctor on a specific date.
 * Returns array of { startTime: Date, endTime: Date, available: boolean }
 */
async function generateSlots(doctorId, date, slotDuration = 30) {
  const targetDate = new Date(date);
  const dayOfWeek = targetDate.getDay();

  // Check if doctor is on leave
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const leave = await DoctorLeave.findOne({
    doctorId,
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  if (leave) {
    return [];
  }

  // Get working hours for this day
  const workingHours = await DoctorWorkingHours.findOne({
    doctorId,
    dayOfWeek,
  });

  if (!workingHours) {
    return [];
  }

  // Get existing booked/held appointments for this day
  const existingAppointments = await Appointment.find({
    doctorId,
    startTime: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['HELD', 'CONFIRMED'] },
  });

  const bookedTimes = new Set(
    existingAppointments.map(apt => apt.startTime.getTime())
  );

  // Generate time slots
  const startMinutes = timeToMinutes(workingHours.startTime);
  const endMinutes = timeToMinutes(workingHours.endTime);
  const slots = [];

  for (let m = startMinutes; m + slotDuration <= endMinutes; m += slotDuration) {
    const slotStart = new Date(targetDate);
    slotStart.setHours(Math.floor(m / 60), m % 60, 0, 0);

    const slotEnd = new Date(targetDate);
    const endM = m + slotDuration;
    slotEnd.setHours(Math.floor(endM / 60), endM % 60, 0, 0);

    // Don't show slots in the past
    const now = new Date();
    if (slotStart <= now) {
      continue;
    }

    slots.push({
      startTime: slotStart,
      endTime: slotEnd,
      time: minutesToTime(m),
      available: !bookedTimes.has(slotStart.getTime()),
    });
  }

  return slots;
}

module.exports = { generateSlots, timeToMinutes, minutesToTime };
