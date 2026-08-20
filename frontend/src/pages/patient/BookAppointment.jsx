import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime } from '../../utils/formatDate';
import { Check, ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import './BookAppointment.css';

export default function BookAppointment() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [step, setStep] = useState(1);
  const [symptoms, setSymptoms] = useState({ description: '', duration: '', severity: '' });
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [appointmentData, setAppointmentData] = useState(null);

  const doctor = location.state?.doctor;
  const slot = location.state?.slot;
  const appointmentId = location.state?.appointmentId || id;

  useEffect(() => {
    if (!doctor || !slot) {
      // Try to load from API
      api.getAppointment(appointmentId).then(d => setAppointmentData(d.appointment)).catch(() => navigate('/doctors'));
    }
  }, []);

  const handleSubmitSymptoms = async () => {
    if (!symptoms.description.trim()) return;
    setLoading(true);
    try {
      await api.submitSymptoms(appointmentId, symptoms);
      setStep(3);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await api.confirmAppointment(appointmentId);
      setConfirmed(true);
      addToast('Appointment confirmed.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not confirm appointment.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const doctorName = doctor?.userId?.name || appointmentData?.doctorId?.userId?.name || 'Doctor';
  const specialty = doctor?.specialtyId?.name || appointmentData?.doctorId?.specialtyId?.name || '';
  const startTime = slot?.startTime || appointmentData?.startTime;

  if (confirmed) {
    return (
      <div className="book-page page">
        <div className="container">
          <div className="confirmation animate-scale-in">
            <div className="confirmation__check">
              <Check size={32} />
            </div>
            <h1 className="text-dashboard">You're all set.</h1>
            <div className="confirmation__details">
              <p className="confirmation__date">{startTime ? formatDate(startTime) : ''}</p>
              <p className="confirmation__time">{startTime ? formatTime(startTime) : ''}</p>
              <p className="confirmation__doctor">{doctorName}</p>
              <p className="confirmation__spec">{specialty}</p>
            </div>
            <p className="text-body">Appointment confirmed.</p>
            <div className="confirmation__actions">
              <Button variant="dark" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
              <Button variant="secondary" onClick={() => navigate(`/appointments/${appointmentId}`)}>View Appointment</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="book-page page">
      <div className="container">
        <button className="book-page__back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="book-page__steps animate-fade-in-up">
          <div className={`book-step ${step >= 1 ? 'book-step--active' : ''}`}>
            <span className="book-step__num">1</span> <span>Symptoms</span>
          </div>
          <div className="book-step__line" />
          <div className={`book-step ${step >= 2 ? 'book-step--active' : ''}`}>
            <span className="book-step__num">2</span> <span>Review</span>
          </div>
          <div className="book-step__line" />
          <div className={`book-step ${step >= 3 ? 'book-step--active' : ''}`}>
            <span className="book-step__num">3</span> <span>Confirm</span>
          </div>
        </div>

        <div className="book-page__content animate-fade-in-up stagger-1">
          {/* Appointment summary sidebar */}
          <div className="book-page__sidebar">
            <div className="book-summary">
              <h3 className="book-summary__title">Your appointment</h3>
              <div className="book-summary__row">
                <span className="book-summary__label">Doctor</span>
                <span className="book-summary__value">{doctorName}</span>
              </div>
              <div className="book-summary__row">
                <span className="book-summary__label">Specialty</span>
                <span className="book-summary__value">{specialty}</span>
              </div>
              {startTime && (
                <>
                  <div className="book-summary__row">
                    <span className="book-summary__label">Date</span>
                    <span className="book-summary__value">{formatDate(startTime, { weekday: undefined })}</span>
                  </div>
                  <div className="book-summary__row">
                    <span className="book-summary__label">Time</span>
                    <span className="book-summary__value">{formatTime(startTime)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Step content */}
          <div className="book-page__main">
            {step === 1 && (
              <div className="book-step-content">
                <h2 className="text-card">Help your doctor prepare.</h2>
                <p className="text-body" style={{ marginBottom: 'var(--space-6)' }}>
                  Tell your doctor what you've been experiencing. This information helps them make the most of your appointment.
                </p>
                <Input
                  type="textarea"
                  label="Your symptoms"
                  placeholder="Describe what you're experiencing..."
                  value={symptoms.description}
                  onChange={e => setSymptoms(p => ({ ...p, description: e.target.value }))}
                  helper="You can mention when the symptoms started, how often they occur, and anything that makes them better or worse."
                />
                <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
                  <Input
                    label="Duration"
                    placeholder="e.g., 2 weeks"
                    value={symptoms.duration}
                    onChange={e => setSymptoms(p => ({ ...p, duration: e.target.value }))}
                  />
                  <div className="input-group input-group--full">
                    <label className="input-group__label">Severity</label>
                    <select
                      className="input-group__input"
                      value={symptoms.severity}
                      onChange={e => setSymptoms(p => ({ ...p, severity: e.target.value }))}
                    >
                      <option value="">Select</option>
                      <option value="MILD">Mild</option>
                      <option value="MODERATE">Moderate</option>
                      <option value="SEVERE">Severe</option>
                    </select>
                  </div>
                </div>
                <p className="text-caption" style={{ marginTop: 'var(--space-4)', fontStyle: 'italic' }}>
                  Your information is shared only with your doctor and used to prepare for your visit.
                </p>
                <div style={{ marginTop: 'var(--space-6)', display: 'flex', gap: 'var(--space-3)' }}>
                  <Button variant="dark" size="lg" onClick={handleSubmitSymptoms} loading={loading} disabled={!symptoms.description.trim()}>
                    Continue
                  </Button>
                  <Button variant="ghost" size="lg" onClick={() => setStep(3)}>Skip</Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="book-step-content">
                <h2 className="text-card">Preparing your visit summary...</h2>
                <div className="ai-loading">
                  <div className="ai-loading__indicator" />
                  <p className="text-body">Analyzing your symptoms to help your doctor prepare.</p>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="book-step-content">
                <h2 className="text-card">Confirm your appointment</h2>
                <p className="text-body" style={{ marginBottom: 'var(--space-6)' }}>
                  Review the details below and confirm your booking.
                </p>
                <Button variant="dark" size="lg" onClick={handleConfirm} loading={loading}>
                  Confirm Appointment
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
