import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Search } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import './FindDoctors.css';

export default function FindDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');

  useEffect(() => {
    api.getSpecialties().then(d => setSpecialties(d.specialties || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search) params.search = search;
        if (specialty) params.specialty = specialty;
        const res = await api.getDoctors(params);
        setDoctors(res.data || []);
      } catch { setDoctors([]); }
      finally { setLoading(false); }
    };
    const timeout = setTimeout(fetchDoctors, 300);
    return () => clearTimeout(timeout);
  }, [search, specialty]);

  return (
    <div className="find-doctors page">
      <div className="container">
        <div className="find-doctors__header animate-fade-in-up">
          <h1 className="text-dashboard">Find your doctor.</h1>
        </div>

        <div className="find-doctors__filters animate-fade-in-up stagger-1">
          <div className="find-doctors__search">
            <Search size={18} className="find-doctors__search-icon" />
            <input
              className="find-doctors__search-input"
              placeholder="Search doctors or specialties"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="find-doctors__specialty-filters">
            <button
              className={`find-doctors__filter-btn ${specialty === '' ? 'find-doctors__filter-btn--active' : ''}`}
              onClick={() => setSpecialty('')}
            >All</button>
            {specialties.map(s => (
              <button
                key={s._id}
                className={`find-doctors__filter-btn ${specialty === s.name ? 'find-doctors__filter-btn--active' : ''}`}
                onClick={() => setSpecialty(s.name)}
              >{s.name}</button>
            ))}
          </div>
        </div>

        <div className="find-doctors__results animate-fade-in-up stagger-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton doctor-skeleton" />
            ))
          ) : doctors.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__text">No doctors found matching your search.</p>
            </div>
          ) : (
            doctors.map(doc => (
              <Link to={`/doctors/${doc._id}`} key={doc._id} className="doctor-card">
                <div className="doctor-card__main">
                  <div className="doctor-card__avatar">
                    {doc.userId?.name?.split(' ').slice(1).map(n => n[0]).join('') || 'D'}
                  </div>
                  <div className="doctor-card__info">
                    <h3 className="doctor-card__name">{doc.userId?.name}</h3>
                    <p className="doctor-card__spec">{doc.specialtyId?.name}</p>
                    <p className="doctor-card__exp">{doc.experience} years experience</p>
                  </div>
                </div>
                {doc.nextAvailableSlot && (
                  <div className="doctor-card__slot">
                    <span className="text-caption">Next available</span>
                    <span className="doctor-card__slot-time">
                      {doc.nextAvailableSlot.time}
                    </span>
                  </div>
                )}
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
