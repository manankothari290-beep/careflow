import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import api from '../../services/api';
import { getGreeting, formatDate, formatTime, formatDateShort, isToday, formatRelativeDate } from '../../utils/formatDate';
import { Calendar, ArrowRight, Clock, Pill } from 'lucide-react';
import Button from '../../components/ui/Button';
import './Dashboard.css';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading } = useFetch(() => api.getAppointments({ limit: 5 }), []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('calendar') === 'connected') {
      addToast('Google Calendar connected successfully!', 'success');
      navigate('/dashboard', { replace: true });
    } else if (params.get('calendar') === 'error') {
      addToast('Failed to connect Google Calendar.', 'error');
      navigate('/dashboard', { replace: true });
    }
  }, [location, addToast, navigate]);

  const appointments = data?.data || [];
  const upcoming = appointments.find(a => new Date(a.startTime) > new Date() && a.status === 'CONFIRMED');

  const handleConnectCalendar = async () => {
    try {
      const data = await api.connectCalendar();
      if (data && data.authUrl) {
        window.location.href = data.authUrl;
      }
    } catch (err) {
      console.error('Failed to connect calendar', err);
    }
  };

  return (
    <div className="dashboard page">
      <div className="container">
        <div className="dashboard__header animate-fade-in-up" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="text-dashboard">{getGreeting()}, {user?.name?.split(' ')[0]}.</h1>
            <p className="text-body">Here's what's happening with your care.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleConnectCalendar}>
            Connect Google Calendar
          </Button>
        </div>

        {/* Upcoming appointment */}
        <section className="dashboard__section animate-fade-in-up stagger-1">
          <h2 className="dashboard__section-title">Upcoming appointment</h2>
          {loading ? (
            <div className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-lg)' }} />
          ) : upcoming ? (
            <Link to={`/appointments/${upcoming._id}`} className="apt-card apt-card--featured">
              <div className="apt-card__top">
                <span className="apt-card__tag">
                  {isToday(upcoming.startTime) ? 'TODAY' : formatRelativeDate(upcoming.startTime)} · {formatTime(upcoming.startTime)}
                </span>
              </div>
              <div className="apt-card__body">
                <div>
                  <h3 className="apt-card__doctor">{upcoming.doctorId?.userId?.name}</h3>
                  <p className="apt-card__spec">{upcoming.doctorId?.specialtyId?.name}</p>
                </div>
                <ArrowRight size={18} className="apt-card__arrow" />
              </div>
            </Link>
          ) : (
            <div className="empty-state">
              <p className="empty-state__text">Nothing scheduled yet.</p>
              <Link to="/doctors">
                <Button variant="secondary" size="sm">Find a Doctor</Button>
              </Link>
            </div>
          )}
        </section>

        {/* Recent care timeline */}
        <section className="dashboard__section animate-fade-in-up stagger-2">
          <h2 className="dashboard__section-title">Recent care</h2>
          {loading ? (
            <div className="skeleton" style={{ height: 160, borderRadius: 'var(--radius-lg)' }} />
          ) : appointments.length > 0 ? (
            <div className="timeline">
              {appointments.slice(0, 5).map(apt => (
                <Link to={`/appointments/${apt._id}`} key={apt._id} className="timeline__item">
                  <div className="timeline__dot" />
                  <div className="timeline__content">
                    <span className="timeline__date">{formatDateShort(apt.startTime)}</span>
                    <span className="timeline__text">
                      {apt.status === 'CONFIRMED' ? 'Appointment confirmed' :
                       apt.status === 'COMPLETED' ? 'Visit completed' :
                       apt.status === 'CANCELLED' ? 'Appointment cancelled' :
                       'Appointment scheduled'}
                    </span>
                    <span className="timeline__detail">
                      {apt.doctorId?.userId?.name} · {apt.doctorId?.specialtyId?.name}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-state__text">No appointments yet.</p>
              <Link to="/doctors">
                <Button variant="secondary" size="sm">Book your first appointment</Button>
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
