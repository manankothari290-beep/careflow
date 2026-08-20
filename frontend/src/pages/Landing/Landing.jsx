import { Link } from 'react-router-dom';
import { useIntersectionObserver } from '../../hooks/useFetch';
import { ArrowRight, Clock, UserCheck, FileText, Calendar } from 'lucide-react';
import Button from '../../components/ui/Button';
import './Landing.css';

function RevealSection({ children, className = '' }) {
  const [ref, isVisible] = useIntersectionObserver();
  return (
    <div ref={ref} className={`reveal ${isVisible ? 'visible' : ''} ${className}`}>
      {children}
    </div>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content">
            <h1 className="hero__title animate-fade-in-up stagger-2">
              Healthcare, thoughtfully scheduled.
            </h1>
            <p className="hero__subtitle animate-fade-in-up stagger-3">
              Book appointments, prepare for your visit, and stay connected with your care team.
            </p>
            <div className="hero__actions animate-fade-in-up stagger-4">
              <Link to="/doctors">
                <Button variant="dark" size="lg" icon={<ArrowRight size={18} />}>
                  Find a Doctor
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">Sign In</Button>
              </Link>
            </div>
          </div>
          <div className="hero__visual animate-fade-in-up stagger-5">
            <div className="hero__card">
              <div className="hero__card-header">
                <span className="hero__card-day">Tuesday, August 25</span>
                <span className="hero__card-label">Your appointments</span>
              </div>
              <div className="hero__card-apt">
                <span className="hero__card-time">09:30</span>
                <div>
                  <span className="hero__card-doctor">Dr. Sarah Mitchell</span>
                  <span className="hero__card-spec">Cardiology</span>
                </div>
                <span className="hero__card-badge hero__card-badge--confirmed">Confirmed</span>
              </div>
              <div className="hero__card-apt">
                <span className="hero__card-time">14:00</span>
                <div>
                  <span className="hero__card-doctor">Dr. Daniel Chen</span>
                  <span className="hero__card-spec">General Medicine</span>
                </div>
                <span className="hero__card-badge hero__card-badge--upcoming">Upcoming</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section landing__features">
        <div className="container">
          <RevealSection>
            <div className="landing__features-grid">
              <div className="feature">
                <div className="feature__icon"><UserCheck size={22} /></div>
                <h3 className="feature__title">Find the right doctor</h3>
                <p className="feature__desc">Search by specialty, availability, and experience. See real-time availability.</p>
              </div>
              <div className="feature">
                <div className="feature__icon"><FileText size={22} /></div>
                <h3 className="feature__title">Prepare for your visit</h3>
                <p className="feature__desc">Submit symptoms beforehand. Your doctor receives a structured summary to make the most of your time.</p>
              </div>
              <div className="feature">
                <div className="feature__icon"><Calendar size={22} /></div>
                <h3 className="feature__title">Stay on track</h3>
                <p className="feature__desc">Calendar sync, medication reminders, and follow-up scheduling — all in one place.</p>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Doctor section */}
      <section className="section landing__doctors">
        <div className="container">
          <RevealSection>
            <h2 className="text-section" style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
              Care starts with the right conversation.
            </h2>
            <p className="text-body" style={{ textAlign: 'center', maxWidth: '540px', margin: '0 auto var(--space-12)' }}>
              Browse specialists, check their availability, and book an appointment in minutes.
            </p>
          </RevealSection>
          <RevealSection>
            <div className="landing__doctor-cards">
              {[
                { name: 'Dr. Sarah Mitchell', spec: 'Cardiology', exp: '12 years experience', slot: 'Today · 4:30 PM' },
                { name: 'Dr. Daniel Chen', spec: 'General Medicine', exp: '8 years experience', slot: 'Tomorrow · 9:00 AM' },
                { name: 'Dr. Priya Sharma', spec: 'Dermatology', exp: '15 years experience', slot: 'Wed · 10:30 AM' },
              ].map(doc => (
                <div className="landing__doctor-card" key={doc.name}>
                  <div className="landing__doctor-info">
                    <div className="landing__doctor-avatar">{doc.name.split(' ').slice(1).map(n => n[0]).join('')}</div>
                    <div>
                      <h3 className="landing__doctor-name">{doc.name}</h3>
                      <p className="landing__doctor-spec">{doc.spec}</p>
                      <p className="landing__doctor-exp">{doc.exp}</p>
                    </div>
                  </div>
                  <div className="landing__doctor-slot">
                    <span className="text-caption">Next available</span>
                    <span className="landing__doctor-slot-time">{doc.slot}</span>
                  </div>
                </div>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* AI Summary preview */}
      <section className="section landing__ai">
        <div className="container">
          <RevealSection>
            <h2 className="text-section" style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
              Tell us what you're experiencing.
            </h2>
            <p className="text-body" style={{ textAlign: 'center', maxWidth: '540px', margin: '0 auto var(--space-12)' }}>
              Before your visit, share your symptoms. The system prepares a structured summary for your doctor.
            </p>
          </RevealSection>
          <RevealSection>
            <div className="landing__ai-panel">
              <div className="ai-panel">
                <span className="text-overline" style={{ color: 'var(--color-text-tertiary)' }}>PRE-VISIT SUMMARY</span>
                <div className="ai-panel__row">
                  <span className="ai-panel__label">Urgency</span>
                  <span className="ai-panel__badge ai-panel__badge--medium">MEDIUM</span>
                </div>
                <div className="ai-panel__section">
                  <span className="ai-panel__label">Chief complaint</span>
                  <p className="ai-panel__text">Persistent headache occurring intermittently for two weeks, with occasional dizziness.</p>
                </div>
                <div className="ai-panel__section">
                  <span className="ai-panel__label">Suggested questions</span>
                  <ol className="ai-panel__questions">
                    <li>Could this be related to sleep patterns or stress levels?</li>
                    <li>Are there accompanying symptoms such as visual changes?</li>
                    <li>Would additional neurological evaluation be recommended?</li>
                  </ol>
                </div>
                <p className="ai-panel__disclaimer">Generated from the patient's submitted symptoms. Not a medical diagnosis.</p>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing__footer">
        <div className="container">
          <div className="landing__footer-inner">
            <span className="navbar__logo">CareFlow</span>
            <p className="text-caption">Healthcare, thoughtfully scheduled.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
