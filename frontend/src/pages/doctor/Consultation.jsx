import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime } from '../../utils/formatDate';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import './Consultation.css';

export default function Consultation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [apt, setApt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState('');
  const [medications, setMedications] = useState([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);

  useEffect(() => {
    api.getAppointment(id).then(d => setApt(d.appointment)).catch(() => navigate(-1)).finally(() => setLoading(false));
  }, [id]);

  const addMedication = () => {
    setMedications(prev => [...prev, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
  };

  const removeMedication = (index) => {
    setMedications(prev => prev.filter((_, i) => i !== index));
  };

  const updateMedication = (index, field, value) => {
    setMedications(prev => prev.map((m, i) => i === index ? { ...m, [field]: value } : m));
  };

  const handleSubmit = async () => {
    if (!notes.trim()) { addToast('Please add clinical notes.', 'error'); return; }
    setSubmitting(true);
    try {
      const validMeds = medications.filter(m => m.name.trim());
      await api.submitConsultation(id, { notes, medications: validMeds.length > 0 ? validMeds : undefined });
      addToast('Consultation submitted successfully.', 'success');
      navigate(`/appointments/${id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page"><div className="container"><div className="skeleton" style={{ height: 400, marginTop: 120 }} /></div></div>;
  if (!apt) return null;

  return (
    <div className="consultation page">
      <div className="container">
        <button className="book-page__back" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>

        <div className="consultation__layout animate-fade-in-up">
          {/* Patient info sidebar */}
          <div className="consultation__sidebar">
            <h3 className="consultation__sidebar-title">Patient</h3>
            <p className="consultation__patient-name">{apt.patientId?.name}</p>
            <p className="text-caption">{formatDate(apt.startTime)} · {formatTime(apt.startTime)}</p>

            {apt.symptom && (
              <div className="consultation__symptoms">
                <h4 className="consultation__sidebar-title" style={{ marginTop: 'var(--space-6)' }}>Symptoms</h4>
                <p className="text-body">{apt.symptom.description}</p>
              </div>
            )}

            {apt.preVisitSummary?.status === 'COMPLETED' && (
              <div className="consultation__ai-summary">
                <span className="text-overline">AI SUMMARY</span>
                <div style={{ marginTop: 'var(--space-3)' }}>
                  <span className={`ai-panel__badge ai-panel__badge--${apt.preVisitSummary.urgency?.toLowerCase()}`}>{apt.preVisitSummary.urgency}</span>
                </div>
                <p className="text-body" style={{ marginTop: 'var(--space-3)' }}>{apt.preVisitSummary.chiefComplaint}</p>
                <p className="ai-panel__disclaimer">AI-generated summary. Review patient information before clinical decisions.</p>
              </div>
            )}
          </div>

          {/* Consultation form */}
          <div className="consultation__main">
            <h2 className="text-card">Clinical notes</h2>
            <Input
              type="textarea"
              placeholder="Enter your clinical notes for this consultation..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{ minHeight: 180 }}
            />

            <h2 className="text-card" style={{ marginTop: 'var(--space-10)' }}>Prescription</h2>
            <div className="consultation__meds">
              {medications.map((med, i) => (
                <div className="consultation__med-row" key={i}>
                  <div className="consultation__med-grid">
                    <Input label="Medication" placeholder="e.g., Paracetamol" value={med.name} onChange={e => updateMedication(i, 'name', e.target.value)} />
                    <Input label="Dosage" placeholder="e.g., 500 mg" value={med.dosage} onChange={e => updateMedication(i, 'dosage', e.target.value)} />
                    <Input label="Frequency" placeholder="e.g., Twice daily" value={med.frequency} onChange={e => updateMedication(i, 'frequency', e.target.value)} />
                    <Input label="Duration" placeholder="e.g., 3 days" value={med.duration} onChange={e => updateMedication(i, 'duration', e.target.value)} />
                  </div>
                  <Input label="Instructions" placeholder="e.g., After meals" value={med.instructions} onChange={e => updateMedication(i, 'instructions', e.target.value)} />
                  {medications.length > 1 && (
                    <button className="consultation__remove-med" onClick={() => removeMedication(i)}><Trash2 size={14} /> Remove</button>
                  )}
                </div>
              ))}
              <Button variant="ghost" size="sm" icon={<Plus size={14} />} onClick={addMedication}>
                Add medication
              </Button>
            </div>

            <div style={{ marginTop: 'var(--space-10)' }}>
              <Button variant="dark" size="lg" onClick={handleSubmit} loading={submitting} disabled={!notes.trim()}>
                Submit consultation
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
