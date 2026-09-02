import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { checkEmail } from '../../services/authApi.js';
import { ApiError } from '../../services/http.js';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STEPS = [
  {
    num: '01',
    titleKey: 'auth.forgotSteps.enterEmail.title',
    descKey: 'auth.forgotSteps.enterEmail.desc',
  },
  {
    num: '02',
    titleKey: 'auth.forgotSteps.verifyIdentity.title',
    descKey: 'auth.forgotSteps.verifyIdentity.desc',
  },
  {
    num: '03',
    titleKey: 'auth.forgotSteps.createPassword.title',
    descKey: 'auth.forgotSteps.createPassword.desc',
  },
];

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError(t('validation.email'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await checkEmail(email.trim());
      navigate('/reset-password', { state: { email: email.trim() }, replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || t('auth.errorSomethingWrong'));
      } else {
        setError(t('auth.errorSomethingWrong'));
      }
    } finally {
      setLoading(false);
    }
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
        {/* Left panel — Password Recovery Workflow */}
        <div className="auth-left">
          <div className="auth-left-content">
            {/* Brand */}
            <div className="auth-left-brand">
              <span className="auth-left-logo">
                <Icon name="ai" size={24} />
              </span>
              <div className="auth-left-brand-text">
                <span className="auth-left-brand-name">Smart Business</span>
                <span className="auth-left-brand-tag">{t('auth.brandTag')}</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="auth-left-title">
              {t('auth.securePasswordRecovery')}<br />
              <span>Recovery</span>
            </h1>
            <p className="auth-left-desc">
              {t('auth.securePasswordRecoveryDesc')}
            </p>

            {/* Steps */}
            <div className="auth-recovery-steps">
              {STEPS.map((s, i) => (
                <div key={i} className="auth-recovery-step" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                  <div className="auth-recovery-step-indicator">
                    <span className={`auth-recovery-step-num ${i === 0 ? 'active' : ''}`}>{s.num}</span>
                    {i < STEPS.length - 1 && <span className="auth-recovery-step-line" />}
                  </div>
                  <div className="auth-recovery-step-body">
                    <span className="auth-recovery-step-title">{t(s.titleKey)}</span>
                    <span className="auth-recovery-step-desc">{t(s.descKey)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="auth-recovery-divider" />

            {/* Trust badges */}
            <div className="auth-recovery-trust">
              {[
                { key: 'auth.enterpriseGradeSecurity', icon: 'check' },
                { key: 'auth.instantEmailVerification', icon: 'check' },
                { key: 'auth.fastReliableRecovery', icon: 'check' },
              ].map((item, i) => (
                <div key={i} className="auth-recovery-trust-item" style={{ animationDelay: `${0.7 + i * 0.08}s` }}>
                  <Icon name={item.icon} size={14} className="recovery-trust-icon" />
                  <span>{t(item.key)}</span>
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
                {t('auth.forgotPassword')}
              </Typography>
              <p className="auth-subtitle">
                {t('auth.forgotPasswordMessage')}
              </p>
            </div>

            {error && (
              <Alert variant="danger" className="auth-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="auth-input-group">
                <Icon name="search" size={16} className="auth-input-icon" />
                <input
                  type="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  className="auth-input"
                  autoComplete="email"
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                className="auth-submit auth-submit--glow"
                loading={loading}
                disabled={loading}
              >
                {t('auth.verifyEmail')}
              </Button>
            </form>

            <div className="auth-footer">
              <Link to="/login" className="auth-link">
                {t('auth.backToSignIn')}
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
