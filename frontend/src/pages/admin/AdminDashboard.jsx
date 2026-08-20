import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Users, Calendar, UserCheck, Activity } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { formatDate, formatTime } from '../../utils/formatDate';
import '../patient/Dashboard.css';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDoctor, setShowCreateDoctor] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [creating, setCreating] = useState(false);
  const { addToast } = useToast();

  const [doctorForm, setDoctorForm] = useState({
    name: '', email: '', password: '', phone: '', specialtyId: '', experience: '', bio: '', slotDuration: '30',
  });
  const [specialties, setSpecialties] = useState([]);

  useEffect(() => {
    Promise.all([
      api.getAdminDashboard(),
      api.getAdminDoctors(),
      api.getSpecialties(),
    ]).then(([s, d, sp]) => {
      setStats(s);
      setDoctors(d.data || []);
      setSpecialties(sp.specialties || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createDoctor({
        ...doctorForm,
        experience: parseInt(doctorForm.experience) || 0,
        slotDuration: parseInt(doctorForm.slotDuration) || 30,
        workingHours: [1, 2, 3, 4, 5].map(day => ({ dayOfWeek: day, startTime: '09:00', endTime: '17:00' })),
      });
      addToast('Doctor created successfully.', 'success');
      setShowCreateDoctor(false);
      const d = await api.getAdminDoctors();
      setDoctors(d.data || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleMarkLeave = async () => {
    if (!leaveDate || !selectedDoctor) return;
    try {
      const result = await api.markDoctorLeave(selectedDoctor._id, { date: leaveDate, reason: leaveReason });
      const affected = result.affectedAppointments?.length || 0;
      addToast(`Leave marked.${affected > 0 ? ` ${affected} appointment(s) affected.` : ''}`, 'info');
      setShowLeaveModal(false);
      setLeaveDate('');
      setLeaveReason('');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="dashboard page">
      <div className="container">
        <div className="dashboard__header animate-fade-in-up">
          <h1 className="text-dashboard">Practice administration.</h1>
        </div>

        {/* Stats */}
        {stats && (
          <div className="admin-stats animate-fade-in-up stagger-1">
            <div className="admin-stat">
              <Users size={18} className="admin-stat__icon" />
              <div>
                <span className="admin-stat__value">{stats.activeDoctors}</span>
                <span className="admin-stat__label">Active doctors</span>
              </div>
            </div>
            <div className="admin-stat">
              <UserCheck size={18} className="admin-stat__icon" />
              <div>
                <span className="admin-stat__value">{stats.totalPatients}</span>
                <span className="admin-stat__label">Patients</span>
              </div>
            </div>
            <div className="admin-stat">
              <Calendar size={18} className="admin-stat__icon" />
              <div>
                <span className="admin-stat__value">{stats.todayAppointments}</span>
                <span className="admin-stat__label">Today's appointments</span>
              </div>
            </div>
            <div className="admin-stat">
              <Activity size={18} className="admin-stat__icon" />
              <div>
                <span className="admin-stat__value">{stats.totalAppointments}</span>
                <span className="admin-stat__label">Total appointments</span>
              </div>
            </div>
          </div>
        )}

        {/* Doctors */}
        <section className="dashboard__section animate-fade-in-up stagger-2">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h2 className="dashboard__section-title" style={{ marginBottom: 0 }}>Doctors</h2>
            <Button variant="dark" size="sm" onClick={() => setShowCreateDoctor(true)}>Add Doctor</Button>
          </div>

          {loading ? (
            <div className="skeleton" style={{ height: 200 }} />
          ) : (
            <div className="admin-doctors">
              {doctors.map(doc => (
                <div key={doc._id} className="admin-doctor-row">
                  <div className="admin-doctor-row__info">
                    <span className="admin-doctor-row__name">{doc.userId?.name}</span>
                    <span className="admin-doctor-row__spec">{doc.specialtyId?.name} · {doc.experience} years</span>
                  </div>
                  <div className="admin-doctor-row__actions">
                    <span className={`admin-doctor-row__status ${doc.isActive ? 'admin-doctor-row__status--active' : ''}`}>
                      {doc.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedDoctor(doc); setShowLeaveModal(true); }}>
                      Mark Leave
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Create Doctor Modal */}
        <Modal isOpen={showCreateDoctor} onClose={() => setShowCreateDoctor(false)} title="Add a new doctor" size="lg">
          <form onSubmit={handleCreateDoctor} className="admin-form">
            <div className="admin-form__grid">
              <Input label="Full name" placeholder="Dr. Name" value={doctorForm.name} onChange={e => setDoctorForm(p => ({ ...p, name: e.target.value }))} required />
              <Input label="Email" type="email" placeholder="doctor@careflow.health" value={doctorForm.email} onChange={e => setDoctorForm(p => ({ ...p, email: e.target.value }))} required />
              <Input label="Password" type="password" placeholder="Initial password" value={doctorForm.password} onChange={e => setDoctorForm(p => ({ ...p, password: e.target.value }))} required />
              <Input label="Phone" placeholder="+1-555-0100" value={doctorForm.phone} onChange={e => setDoctorForm(p => ({ ...p, phone: e.target.value }))} />
              <div className="input-group input-group--full">
                <label className="input-group__label">Specialty</label>
                <select className="input-group__input" value={doctorForm.specialtyId} onChange={e => setDoctorForm(p => ({ ...p, specialtyId: e.target.value }))} required>
                  <option value="">Select specialty</option>
                  {specialties.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <Input label="Experience (years)" type="number" placeholder="10" value={doctorForm.experience} onChange={e => setDoctorForm(p => ({ ...p, experience: e.target.value }))} />
              <Input label="Slot duration (min)" type="number" placeholder="30" value={doctorForm.slotDuration} onChange={e => setDoctorForm(p => ({ ...p, slotDuration: e.target.value }))} />
            </div>
            <div style={{ marginTop: 'var(--space-6)' }}>
              <Button type="submit" variant="dark" loading={creating}>Create Doctor</Button>
            </div>
          </form>
        </Modal>

        {/* Leave Modal */}
        <Modal isOpen={showLeaveModal} onClose={() => setShowLeaveModal(false)} title={`Mark leave for ${selectedDoctor?.userId?.name}`} size="sm">
          <Input label="Date" type="date" value={leaveDate} onChange={e => setLeaveDate(e.target.value)} />
          <Input label="Reason (optional)" placeholder="e.g., Personal leave" value={leaveReason} onChange={e => setLeaveReason(e.target.value)} style={{ marginTop: 'var(--space-4)' }} />
          <p className="text-caption" style={{ marginTop: 'var(--space-4)', fontStyle: 'italic' }}>
            Marking this day as leave will notify affected patients and cancel their appointments.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowLeaveModal(false)}>Cancel</Button>
            <Button variant="dark" onClick={handleMarkLeave} disabled={!leaveDate}>Confirm Leave</Button>
          </div>
        </Modal>
      </div>
    </div>
  );
}
