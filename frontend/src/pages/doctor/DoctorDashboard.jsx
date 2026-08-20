import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getGreeting, formatTime } from '../../utils/formatDate';
import { Clock, ArrowRight } from 'lucide-react';
import '../patient/Dashboard.css';
import './DoctorDashboard.css';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTodayAppointments()
      .then(d => setAppointments(d.appointments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const now = new Date();
  const currentApt = appointments.find(a => {
    const start = new Date(a.startTime);
    const end = new Date(a.endTime);
    return now >= start && now <= end;
  });

  return (
    <div className="dashboard page">
      <div className="container">
        <div className="dashboard__header animate-fade-in-up">
          <h1 className="text-dashboard">{getGreeting()}, {user?.name?.split(' ')[0]}.</h1>
          <p className="text-body">
            {appointments.length > 0
              ? `You have ${appointments.length} appointment${appointments.length > 1 ? 's' : ''} today.`
              : 'No appointments scheduled for today.'}
          </p>
        </div>

        <section className="dashboard__section animate-fade-in-up stagger-1">
          <h2 className="dashboard__section-title">Today's schedule</h2>
          {loading ? (
            <div className="skeleton" style={{ height: 200, borderRadius: 'var(--radius-lg)' }} />
          ) : appointments.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__text">No appointments today.</p>
            </div>
          ) : (
            <div className="schedule">
              {appointments.map(apt => {
                const isCurrent = currentApt?._id === apt._id;
                return (
                  <Link to={`/appointments/${apt._id}`} key={apt._id} className={`schedule__item ${isCurrent ? 'schedule__item--current' : ''}`}>
                    <div className="schedule__time">
                      <Clock size={14} />
                      {formatTime(apt.startTime)}
                    </div>
                    <div className="schedule__info">
                      <span className="schedule__patient">{apt.patientId?.name}</span>
                      <span className="schedule__type">
                        {apt.symptom ? 'Symptoms submitted' : apt.status === 'COMPLETED' ? 'Completed' : 'General consultation'}
                      </span>
                    </div>
                    {apt.preVisitSummary?.urgency && (
                      <span className={`ai-panel__badge ai-panel__badge--${apt.preVisitSummary.urgency.toLowerCase()}`}>
                        {apt.preVisitSummary.urgency}
                      </span>
                    )}
                    <ArrowRight size={16} className="schedule__arrow" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
