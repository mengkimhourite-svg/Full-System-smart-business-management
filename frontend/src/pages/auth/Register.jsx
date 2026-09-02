import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { register as apiRegister } from '../../services/authApi.js';
import { ApiError } from '../../services/http.js';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', className: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 2) return { score: Math.min(score, 2), label: 'Weak', className: 'weak' };
  if (score <= 3) return { score: 3, label: 'Medium', className: 'medium' };
  return { score: 5, label: 'Strong', className: 'strong' };
}

export default function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = t('validation.required', { field: t('common.field.name') });
    if (!form.email.trim()) e.email = t('validation.emailRequired');
    else if (!EMAIL_RE.test(form.email)) e.email = t('validation.email');
    if (!form.password) e.password = t('validation.passwordRequired');
    else if (form.password.length < 8) e.password = t('validation.passwordMin');
    if (form.confirmPassword !== form.password) e.confirmPassword = t('validation.passwordsMatch');
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await apiRegister({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/login', { state: { message: t('auth.accountCreated') } });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message || t('auth.registrationFailed')
          : t('auth.registrationFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  const setField = (field) => (e) => {
    const val = typeof e === 'string' ? e : e.target.value;
    setForm((f) => ({ ...f, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  return (
    <div className="auth-page">
      {/* Animated Background */}
      <div className="auth-particles">
        <div className="auth-orb auth-orb--blue" />
        <div className="auth-orb auth-orb--cyan" />
        <div className="auth-orb auth-orb--violet" />
        <div className="auth-orb auth-orb--pink" />
        <div className="auth-streak auth-streak--1" />
        <div className="auth-streak auth-streak--2" />
        <div className="auth-streak auth-streak--3" />
        <div className="auth-grid-overlay" />
      </div>

      <div className="auth-container">
        {/* Left panel */}
        <div className="auth-left">
          <div className="auth-left-content">
            <div className="auth-left-brand">
              <span className="auth-left-logo">
                <Icon name="ai" size={24} />
              </span>
              <div className="auth-left-brand-text">
                <span className="auth-left-brand-name">Smart Business</span>
                <span className="auth-left-brand-tag">{t('auth.brandTag')}</span>
              </div>
            </div>

            <h1 className="auth-left-title">
              {t('auth.registerTitle')}<br />
              <span>{t('auth.heroTitle2')}</span>
            </h1>

            <p className="auth-left-desc">
              {t('auth.registerDesc')}
            </p>

            {/* Steps */}
            <div className="auth-recovery-steps">
              {[
                { num: '01', title: 'Create Account', desc: 'Fill in your details to get started.' },
                { num: '02', title: 'Verify Email', desc: 'Confirm your email address.' },
                { num: '03', title: 'Start Managing', desc: 'Access your business dashboard.' },
              ].map((s, i) => (
                <div key={i} className="auth-recovery-step" style={{ animationDelay: `${0.4 + i * 0.12}s` }}>
                  <div className="auth-recovery-step-indicator">
                    <span className="auth-recovery-step-num">{s.num}</span>
                    {i < 2 && <span className="auth-recovery-step-line" />}
                  </div>
                  <div className="auth-recovery-step-body">
                    <span className="auth-recovery-step-title">{s.title}</span>
                    <span className="auth-recovery-step-desc">{s.desc}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="auth-recovery-divider" />

            <div className="auth-recovery-trust">
              {['Enterprise-Grade Security', 'Instant Email Verification', 'Full Access to Dashboard'].map((item, i) => (
                <div key={i} className="auth-recovery-trust-item" style={{ animationDelay: `${0.8 + i * 0.08}s` }}>
                  <Icon name="check" size={14} className="recovery-trust-icon" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="auth-right">
          <div className="auth-card">
            <div className="auth-head">
              <span className="auth-card-logo">
                <Icon name="ai" size={22} />
              </span>
              <Typography variant="h2" className="auth-title">
                {t('auth.createAccount')}
              </Typography>
              <p className="auth-subtitle">{t('auth.createAccountSubtitle')}</p>
            </div>

            {error && (
              <Alert variant="danger" className="auth-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {/* Name */}
              <div className="auth-input-group" style={{ animationDelay: '0.15s' }}>
                <Icon name="customers" size={16} className="auth-input-icon" />
                <input
                  type="text"
                  placeholder={t('auth.namePlaceholder')}
                  value={form.name}
                  onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); if (errors.name) setErrors((p) => ({ ...p, name: '' })); }}
                  className="auth-input"
                  autoComplete="name"
                  disabled={loading}
                />
                {errors.name && <span className="auth-input-error">{errors.name}</span>}
              </div>

              {/* Email */}
              <div className="auth-input-group" style={{ animationDelay: '0.25s' }}>
                <Icon name="search" size={16} className="auth-input-icon" />
                <input
                  type="email"
                  placeholder={t('auth.registerEmailPlaceholder')}
                  value={form.email}
                  onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); if (errors.email) setErrors((p) => ({ ...p, email: '' })); }}
                  className="auth-input"
                  autoComplete="email"
                  disabled={loading}
                />
                {errors.email && <span className="auth-input-error">{errors.email}</span>}
              </div>

              {/* Password */}
              <div className="auth-input-group" style={{ animationDelay: '0.35s' }}>
                <Icon name="eye" size={16} className="auth-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 8 characters"
                  value={form.password}
                  onChange={(e) => { setForm((f) => ({ ...f, password: e.target.value })); if (errors.password) setErrors((p) => ({ ...p, password: '' })); }}
                  className="auth-input"
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={loading}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                </button>
                {errors.password && <span className="auth-input-error">{errors.password}</span>}

                {/* Strength Meter */}
                {form.password && (
                  <div style={{ marginTop: 6 }}>
                    <div className="auth-strength-meter">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className={`auth-strength-bar ${i <= strength.score ? 'active' : ''} ${i <= strength.score ? strength.className : ''}`}
                        />
                      ))}
                    </div>
                    <span className={`auth-strength-label ${strength.className}`}>{strength.label}</span>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="auth-input-group" style={{ animationDelay: '0.45s' }}>
                <Icon name="check" size={16} className="auth-input-icon" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  value={form.confirmPassword}
                  onChange={(e) => { setForm((f) => ({ ...f, confirmPassword: e.target.value })); if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' })); }}
                  className="auth-input"
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowConfirm((v) => !v)}
                  disabled={loading}
                >
                  <Icon name={showConfirm ? 'eye-off' : 'eye'} size={16} />
                </button>
                {errors.confirmPassword && <span className="auth-input-error">{errors.confirmPassword}</span>}
              </div>

              {/* Submit */}
              <Button
                type="submit"
                loading={loading}
                className="auth-submit"
                disabled={loading}
                style={{ animationDelay: '0.55s' }}
              >
                {t('auth.createAccount')}
              </Button>
            </form>

            {/* Footer */}
            <div className="auth-footer">
              <Link to="/login" className="auth-register-link">
                {t('auth.alreadyHaveAccount')} <span>{t('common.signIn')}</span>
              </Link>
            </div>

            {/* Security */}
            <div className="auth-security">
              <span className="auth-security-item">
                <Icon name="eye" size={12} /> {t('auth.sslSecured')}
              </span>
              <span className="auth-security-item">
                <Icon name="check" size={12} /> {t('auth.enterpriseSecurity')}
              </span>
              <span className="auth-security-item">
                <Icon name="globe" size={12} /> {t('auth.cloudPowered')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
