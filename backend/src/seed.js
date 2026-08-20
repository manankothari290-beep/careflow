const mongoose = require('mongoose');
const connectDB = require('./config/database');
const { User, Doctor, Specialty, DoctorWorkingHours } = require('./models');

const specialties = [
  { name: 'Cardiology', description: 'Heart and cardiovascular system' },
  { name: 'General Medicine', description: 'Primary care and general health' },
  { name: 'Dermatology', description: 'Skin, hair, and nail conditions' },
  { name: 'Orthopedics', description: 'Bones, joints, and musculoskeletal system' },
  { name: 'Neurology', description: 'Brain, spine, and nervous system' },
];

const doctors = [
  {
    email: 'sarah.mitchell@careflow.health',
    password: 'doctor123',
    name: 'Dr. Sarah Mitchell',
    phone: '+1-555-0101',
    specialty: 'Cardiology',
    experience: 12,
    bio: 'Board-certified cardiologist with expertise in preventive cardiology and heart failure management.',
    slotDuration: 30,
  },
  {
    email: 'daniel.chen@careflow.health',
    password: 'doctor123',
    name: 'Dr. Daniel Chen',
    phone: '+1-555-0102',
    specialty: 'General Medicine',
    experience: 8,
    bio: 'Experienced general practitioner focused on holistic patient care and chronic disease management.',
    slotDuration: 20,
  },
  {
    email: 'priya.sharma@careflow.health',
    password: 'doctor123',
    name: 'Dr. Priya Sharma',
    phone: '+1-555-0103',
    specialty: 'Dermatology',
    experience: 15,
    bio: 'Dermatologist specializing in clinical and cosmetic dermatology with extensive research experience.',
    slotDuration: 30,
  },
  {
    email: 'james.wilson@careflow.health',
    password: 'doctor123',
    name: 'Dr. James Wilson',
    phone: '+1-555-0104',
    specialty: 'Orthopedics',
    experience: 20,
    bio: 'Orthopedic surgeon with expertise in sports medicine and joint replacement procedures.',
    slotDuration: 30,
  },
  {
    email: 'aisha.patel@careflow.health',
    password: 'doctor123',
    name: 'Dr. Aisha Patel',
    phone: '+1-555-0105',
    specialty: 'Neurology',
    experience: 10,
    bio: 'Neurologist focused on headache disorders, epilepsy, and neurodegenerative conditions.',
    slotDuration: 30,
  },
];

// Monday-Friday, 9am-5pm working hours
const defaultWorkingHours = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '17:00' },
];

async function seed() {
  await connectDB();

  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Doctor.deleteMany({}),
    Specialty.deleteMany({}),
    DoctorWorkingHours.deleteMany({}),
  ]);

  console.log('Creating specialties...');
  const createdSpecialties = await Specialty.insertMany(specialties);
  const specialtyMap = {};
  createdSpecialties.forEach(s => { specialtyMap[s.name] = s._id; });

  console.log('Creating admin user...');
  await User.create({
    email: 'admin@careflow.health',
    passwordHash: 'admin123',
    name: 'Admin',
    role: 'ADMIN',
  });

  console.log('Creating doctors...');
  for (const doc of doctors) {
    const user = await User.create({
      email: doc.email,
      passwordHash: doc.password,
      name: doc.name,
      phone: doc.phone,
      role: 'DOCTOR',
    });

    const doctor = await Doctor.create({
      userId: user._id,
      specialtyId: specialtyMap[doc.specialty],
      experience: doc.experience,
      bio: doc.bio,
      slotDuration: doc.slotDuration,
    });

    // Create working hours
    const hours = defaultWorkingHours.map(wh => ({
      doctorId: doctor._id,
      ...wh,
    }));
    await DoctorWorkingHours.insertMany(hours);
  }

  console.log('Creating sample patients...');
  const patients = [
    { email: 'manan@example.com', password: 'patient123', name: 'Manan Kothari', phone: '+1-555-0201' },
    { email: 'alex@example.com', password: 'patient123', name: 'Alex Johnson', phone: '+1-555-0202' },
    { email: 'emma@example.com', password: 'patient123', name: 'Emma Davis', phone: '+1-555-0203' },
  ];

  for (const patient of patients) {
    await User.create({
      email: patient.email,
      passwordHash: patient.password,
      name: patient.name,
      phone: patient.phone,
      role: 'PATIENT',
    });
  }

  console.log('Seed completed successfully!');
  console.log('');
  console.log('Login credentials:');
  console.log('  Admin: admin@careflow.health / admin123');
  console.log('  Doctor: sarah.mitchell@careflow.health / doctor123');
  console.log('  Patient: manan@example.com / patient123');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
