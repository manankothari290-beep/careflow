import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import './Auth.css';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await register(form.email, form.password, form.name, form.phone);
      addToast('Account created successfully.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card animate-fade-in-up">
        <h1 className="auth-card__title">Create your account</h1>
        <p className="auth-card__subtitle">Join CareFlow to manage your healthcare appointments.</p>

        <form onSubmit={handleSubmit} className="auth-card__form">
          {error && <div className="auth-card__error">{error}</div>}
          <Input label="Full name" placeholder="Manan Kothari" value={form.name} onChange={update('name')} required />
          <Input label="Email" type="email" placeholder="you@example.com" value={form.email} onChange={update('email')} required />
          <Input label="Phone" type="tel" placeholder="+1-555-0100" value={form.phone} onChange={update('phone')} />
          <Input label="Password" type="password" placeholder="At least 6 characters" value={form.password} onChange={update('password')} required />
          <Input label="Confirm password" type="password" placeholder="Repeat your password" value={form.confirmPassword} onChange={update('confirmPassword')} required />
          <Button type="submit" variant="dark" size="lg" fullWidth loading={loading}>
            Create Account
          </Button>
        </form>

        <p className="auth-card__footer">
          Already have an account? <Link to="/login" className="auth-card__link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
