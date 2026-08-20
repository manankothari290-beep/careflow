const { Doctor, Specialty, DoctorWorkingHours, DoctorLeave, User } = require('../models');
const { NotFoundError } = require('../utils/errors');
const { generateSlots } = require('../utils/slots');

class DoctorService {
  async list({ specialty, search, page = 1, limit = 10 }) {
    const query = { isActive: true };

    if (specialty) {
      const spec = await Specialty.findOne({ name: { $regex: specialty, $options: 'i' } });
      if (spec) {
        query.specialtyId = spec._id;
      } else {
        return { doctors: [], total: 0 };
      }
    }

    let doctorQuery = Doctor.find(query)
      .populate('userId', 'name email phone')
      .populate('specialtyId', 'name description')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const [doctors, total] = await Promise.all([
      doctorQuery,
      Doctor.countDocuments(query),
    ]);

    // If search term provided, filter by doctor name
    let filtered = doctors;
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = doctors.filter(d =>
        d.userId && d.userId.name && d.userId.name.toLowerCase().includes(searchLower)
      );
    }

    // Get next available slot for each doctor
    const enriched = await Promise.all(
      filtered.map(async (doc) => {
        const nextSlot = await this.getNextAvailableSlot(doc._id, doc.slotDuration);
        return {
          ...doc,
          nextAvailableSlot: nextSlot,
        };
      })
    );

    return { doctors: enriched, total };
  }

  async getById(doctorId) {
    const doctor = await Doctor.findById(doctorId)
      .populate('userId', 'name email phone')
      .populate('specialtyId', 'name description')
      .lean();

    if (!doctor) {
      throw new NotFoundError('Doctor not found');
    }

    const workingHours = await DoctorWorkingHours.find({ doctorId }).lean();

    return { ...doctor, workingHours };
  }

  async getAvailability(doctorId, date) {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      throw new NotFoundError('Doctor not found');
    }

    const slots = await generateSlots(doctorId, date, doctor.slotDuration);
    return slots;
  }

  async getNextAvailableSlot(doctorId, slotDuration = 30) {
    // Check next 14 days
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);

      const slots = await generateSlots(doctorId, date, slotDuration);
      const available = slots.find(s => s.available);
      if (available) {
        return available;
      }
    }
    return null;
  }

  async getSpecialties() {
    return Specialty.find().sort({ name: 1 }).lean();
  }
}

module.exports = new DoctorService();
