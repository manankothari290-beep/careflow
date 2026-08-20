import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime } from '../../utils/formatDate';
import { ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import './AppointmentDetail.css';

export default function AppointmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [apt, setApt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModal, setCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api.getAppointment(id).then(d => setApt(d.appointment)).catch(() => navigate(-1)).finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.cancelAppointment(id);
      addToast('Appointment cancelled.', 'info');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCancelling(false);
      setCancelModal(false);
    }
  };

  if (loading) return <div className="page"><div className="container"><div className="skeleton" style={{ height: 300, marginTop: 120 }} /></div></div>;
  if (!apt) return null;

  const doctorName = apt.doctorId?.userId?.name || 'Doctor';
  const specialty = apt.doctorId?.specialtyId?.name || '';

  return (
    <div className="apt-detail page">
      <div className="container">
        <button className="book-page__back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="apt-detail__header animate-fade-in-up">
          <div>
            <span className={`apt-detail__status apt-detail__status--${apt.status.toLowerCase()}`}>{apt.status}</span>
            <h1 className="text-dashboard" style={{ marginTop: 'var(--space-2)' }}>
              Appointment with {doctorName}
            </h1>
            <p className="text-body">{specialty}</p>
          </div>
        </div>

        <div className="apt-detail__grid animate-fade-in-up stagger-1">
          <div className="apt-detail__info">
            <div className="apt-detail__row"><span className="apt-detail__label">Date</span><span className="apt-detail__value">{formatDate(apt.startTime)}</span></div>
            <div className="apt-detail__row"><span className="apt-detail__label">Time</span><span className="apt-detail__value">{formatTime(apt.startTime)}</span></div>
            <div className="apt-detail__row"><span className="apt-detail__label">Status</span><span className="apt-detail__value">{apt.status}</span></div>
          </div>

          {/* Symptoms */}
          {apt.symptom && (
            <div className="apt-detail__panel">
              <h3 className="apt-detail__panel-title">Symptoms</h3>
              <p className="text-body">{apt.symptom.description}</p>
              {apt.symptom.duration && <p className="text-caption">Duration: {apt.symptom.duration}</p>}
              {apt.symptom.severity && <p className="text-caption">Severity: {apt.symptom.severity}</p>}
            </div>
          )}

          {/* Pre-visit summary */}
          {apt.preVisitSummary && apt.preVisitSummary.status === 'COMPLETED' && (
            <div className="apt-detail__panel ai-panel">
              <span className="text-overline">PRE-VISIT SUMMARY</span>
              <div className="ai-panel__row">
                <span className="ai-panel__label">Urgency</span>
                <span className={`ai-panel__badge ai-panel__badge--${apt.preVisitSummary.urgency?.toLowerCase()}`}>{apt.preVisitSummary.urgency}</span>
              </div>
              <div className="ai-panel__section">
                <span className="ai-panel__label">Chief complaint</span>
                <p className="ai-panel__text">{apt.preVisitSummary.chiefComplaint}</p>
              </div>
              {apt.preVisitSummary.suggestedQuestions?.length > 0 && (
                <div className="ai-panel__section">
                  <span className="ai-panel__label">Suggested questions</span>
                  <ol className="ai-panel__questions">
                    {apt.preVisitSummary.suggestedQuestions.map((q, i) => <li key={i}>{q}</li>)}
                  </ol>
                </div>
              )}
              <p className="ai-panel__disclaimer">Generated from the patient's submitted symptoms. Not a medical diagnosis.</p>
            </div>
          )}

          {/* Post-visit summary */}
          {apt.postVisitSummary && apt.postVisitSummary.status === 'COMPLETED' && (
            <div className="apt-detail__panel">
              <h3 className="apt-detail__panel-title">Your visit summary</h3>
              {apt.postVisitSummary.discussed && (
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <span className="apt-detail__label">What we discussed</span>
                  <p className="text-body">{apt.postVisitSummary.discussed}</p>
                </div>
              )}
              {apt.postVisitSummary.medicationSchedule?.length > 0 && (
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <span className="apt-detail__label">Your medications</span>
                  <div className="med-table">
                    {apt.postVisitSummary.medicationSchedule.map((m, i) => (
                      <div className="med-table__row" key={i}>
                        <span className="med-table__name">{m.medication}</span>
                        <span className="med-table__schedule">{m.schedule}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {apt.postVisitSummary.nextSteps?.length > 0 && (
                <div>
                  <span className="apt-detail__label">Next steps</span>
                  <ol className="ai-panel__questions">
                    {apt.postVisitSummary.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Prescription */}
          {apt.prescription && (
            <div className="apt-detail__panel">
              <h3 className="apt-detail__panel-title">Prescription</h3>
              {apt.prescription.medications?.map((m, i) => (
                <div className="med-row" key={i}>
                  <div><strong>{m.name}</strong> {m.dosage}</div>
                  <div className="text-caption">{m.frequency} · {m.duration}</div>
                  {m.instructions && <div className="text-caption" style={{ fontStyle: 'italic' }}>{m.instructions}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        {['HELD', 'CONFIRMED'].includes(apt.status) && (
          <div className="apt-detail__actions animate-fade-in-up stagger-2">
            <Button variant="secondary" size="sm" onClick={() => setCancelModal(true)}>
              Cancel appointment
            </Button>
          </div>
        )}

        <Modal isOpen={cancelModal} onClose={() => setCancelModal(false)} title="Cancel this appointment?" size="sm">
          <p className="text-body">Your doctor and calendar will be notified.</p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setCancelModal(false)}>Keep appointment</Button>
            <Button variant="danger" onClick={handleCancel} loading={cancelling}>Cancel appointment</Button>
          </div>
        </Modal>
      </div>
    </div>
  );
}
