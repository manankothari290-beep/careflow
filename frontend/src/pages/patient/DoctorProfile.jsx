import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import './DoctorProfile.css';

export default function DoctorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  // Generate dates for next 7 days
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  useEffect(() => {
    api.getDoctor(id).then(setDoctor).catch(() => {}).finally(() => setLoading(false));
    if (!selectedDate) {
      const today = new Date().toISOString().split('T')[0];
      setSelectedDate(today);
    }
  }, [id]);

  useEffect(() => {
    if (!selectedDate) return;
    setSelectedSlot(null);
    api.getDoctorAvailability(id, selectedDate)
      .then(d => setSlots(d.slots || []))
      .catch(() => setSlots([]));
  }, [id, selectedDate]);

  const handleBook = async () => {
    if (!user) { navigate('/login'); return; }
    if (!selectedSlot) return;
    setBooking(true);
    try {
      const hold = await api.holdSlot({ doctorId: id, startTime: selectedSlot.startTime });
      navigate(`/book/${hold.appointment._id}`, {
        state: { doctor, slot: selectedSlot, appointmentId: hold.appointment._id }
      });
    } catch (err) {
      addToast(err.message || 'That slot is no longer available.', 'error');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return <div className="doctor-profile page"><div className="container"><div className="skeleton" style={{ height: 400 }} /></div></div>;
  }

  if (!doctor) {
    return <div className="doctor-profile page"><div className="container"><p>Doctor not found.</p></div></div>;
  }

  return (
    <div className="doctor-profile page">
      <div className="container">
        <div className="dp__header animate-fade-in-up">
          <div className="dp__avatar">{doctor.userId?.name?.split(' ').slice(1).map(n => n[0]).join('')}</div>
          <div>
            <h1 className="text-dashboard">{doctor.userId?.name}</h1>
            <p className="dp__spec">{doctor.specialtyId?.name} · {doctor.experience} years experience</p>
            {doctor.bio && <p className="dp__bio">{doctor.bio}</p>}
          </div>
        </div>

        <div className="dp__booking animate-fade-in-up stagger-1">
          <h2 className="dp__section-title">Available appointments</h2>

          <div className="dp__dates">
            {dates.map(d => {
              const dateStr = d.toISOString().split('T')[0];
              const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
              const dayNum = d.getDate();
              return (
                <button
                  key={dateStr}
                  className={`dp__date-btn ${selectedDate === dateStr ? 'dp__date-btn--active' : ''}`}
                  onClick={() => setSelectedDate(dateStr)}
                >
                  <span className="dp__date-day">{dayName}</span>
                  <span className="dp__date-num">{dayNum}</span>
                </button>
              );
            })}
          </div>

          <div className="dp__slots">
            {slots.length === 0 ? (
              <p className="text-body" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                No available slots on this date.
              </p>
            ) : (
              <div className="dp__slots-grid">
                {slots.map(slot => (
                  <button
                    key={slot.time}
                    className={`dp__slot ${selectedSlot?.time === slot.time ? 'dp__slot--selected' : ''} ${!slot.available ? 'dp__slot--taken' : ''}`}
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedSlot && (
            <div className="dp__confirm animate-fade-in-up">
              <Button variant="dark" size="lg" onClick={handleBook} loading={booking}>
                Book {selectedSlot.time} appointment
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
