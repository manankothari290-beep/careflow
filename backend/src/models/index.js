const User = require('./User');
const Doctor = require('./Doctor');
const Specialty = require('./Specialty');
const DoctorWorkingHours = require('./DoctorWorkingHours');
const DoctorLeave = require('./DoctorLeave');
const Appointment = require('./Appointment');
const Symptom = require('./Symptom');
const PreVisitSummary = require('./PreVisitSummary');
const ConsultationNote = require('./ConsultationNote');
const Prescription = require('./Prescription');
const PostVisitSummary = require('./PostVisitSummary');
const MedicationReminder = require('./MedicationReminder');
const Notification = require('./Notification');
const CalendarEvent = require('./CalendarEvent');
const OAuthAccount = require('./OAuthAccount');
const AuditLog = require('./AuditLog');

module.exports = {
  User,
  Doctor,
  Specialty,
  DoctorWorkingHours,
  DoctorLeave,
  Appointment,
  Symptom,
  PreVisitSummary,
  ConsultationNote,
  Prescription,
  PostVisitSummary,
  MedicationReminder,
  Notification,
  CalendarEvent,
  OAuthAccount,
  AuditLog,
};
