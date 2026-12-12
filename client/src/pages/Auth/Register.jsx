import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageContainer from '../../components/layout/PageContainer';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { QuizLogo } from '../../assets/icons/CategoryIcons';
import { StackedBooks, QuizNotepad } from '../../assets/illustrations/Illustrations';
import { User, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';

export const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordChecks = {
    minLength: password.length >= 6,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name || !email || !password) {
      setError('Please fill in all required fields');
      return;
    }

    if (!passwordChecks.minLength) {
      setError('Password must be at least 6 characters long');
      return;
    }
    if (!passwordChecks.uppercase) {
      setError('Password must include at least one uppercase letter (A-Z)');
      return;
    }
    if (!passwordChecks.lowercase) {
      setError('Password must include at least one lowercase letter (a-z)');
      return;
    }
    if (!passwordChecks.number) {
      setError('Password must include at least one number (0-9)');
      return;
    }
    if (!passwordChecks.special) {
      setError('Password must include at least one special character (e.g. @, #, $, !, %)');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await register(name, email, password, role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer hideNavbar hideFooter maxWidth="1000px" className="qm-auth-page">
      <div className="qm-auth-card-wrapper">
        <div className="qm-auth-card">
          <div className="qm-auth-logo-header">
            <Link to="/">
              <QuizLogo size={36} />
            </Link>
            <h1 className="qm-auth-title">Create an Account</h1>
            <p className="qm-auth-subtitle">Join thousands of students and creators today.</p>
          </div>

          {error && (
            <div className="qm-form-error-banner">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="qm-auth-form">
            <Input
              label="Full Name"
              id="register-name"
              placeholder="e.g. Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={<User size={18} />}
              required
            />

            <Input
              label="Email Address"
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail size={18} />}
              required
            />

            <Input
              as="select"
              label="Account Role"
              id="register-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="student">Student (Take Quizzes & Track Progress)</option>
              <option value="teacher">Teacher (Create Quizzes, AI Gen & Gradebooks)</option>
            </Input>

            <Input
              label="Password"
              id="register-password"
              type="password"
              placeholder="e.g. Quiz@2026"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<Lock size={18} />}
              required
            />

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 12px',
                fontSize: '12px',
                marginTop: '-6px',
                marginBottom: '6px',
              }}
            >
              {[
                { ok: passwordChecks.minLength, label: '6+ chars' },
                { ok: passwordChecks.uppercase, label: '1 uppercase (A-Z)' },
                { ok: passwordChecks.lowercase, label: '1 lowercase (a-z)' },
                { ok: passwordChecks.number, label: '1 number (0-9)' },
                { ok: passwordChecks.special, label: '1 special (@#$!)' },
              ].map((rule) => (
                <span
                  key={rule.label}
                  style={{
                    color: rule.ok ? '#059669' : 'var(--text-secondary, #64748b)',
                    fontWeight: rule.ok ? 600 : 400,
                  }}
                >
                  {rule.ok ? '✓' : '•'} {rule.label}
                </span>
              ))}
            </div>

            <Input
              label="Confirm Password"
              id="register-confirm-password"
              type="password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              icon={<Lock size={18} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="auth-submit-btn"
              icon={<ArrowRight size={18} />}
              iconPosition="right"
            >
              Get Started
            </Button>
          </form>

          <p className="auth-switch-text">
            Already have an account?{' '}
            <Link to="/login" className="auth-switch-link">
              Sign in
            </Link>
          </p>
        </div>

        {/* Auth Art Column */}
        <div className="qm-auth-art-column" aria-hidden="true">
          <div className="auth-art-badge">
            <QuizNotepad width={200} height={220} />
          </div>
          <div className="auth-art-books">
            <StackedBooks width={220} height={150} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default Register;
