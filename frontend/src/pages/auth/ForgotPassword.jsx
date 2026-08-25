import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import AiParticles from '../../components/ai/AiParticles.jsx';
import MouseGlow from '../../components/common/MouseGlow.jsx';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STEPS = [
  {
    num: '01',
    title: 'Enter Email',
    desc: 'Provide your registered email address.',
  },
  {
    num: '02',
    title: 'Verify Identity',
    desc: 'Check your email and open the password reset link.',
  },
  {
    num: '03',
    title: 'Create New Password',
    desc: 'Set a strong and secure new password.',
  },
];

const TRUST = [
  'Enterprise-Grade Security',
  'Secure Email Verification',
  'Fast & Reliable Recovery',
];

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError(t('validation.email'));
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <div className="login-page">
      <MouseGlow />
      <AiParticles />
      <div className="login-grid" />
      <div className="login-streak login-streak--1" />
      <div className="login-streak login-streak--2" />
      <div className="login-streak login-streak--3" />
      <div className="login-orb login-orb--blue" />
      <div className="login-orb login-orb--cyan" />
      <div className="login-orb login-orb--violet" />

      <div className="login-container">
        {/* Left panel — Password Recovery Workflow */}
        <div className="login-left">
          <div className="login-left-content">
            {/* Brand */}
            <div className="login-left-brand">
              <span className="login-left-logo">
                <Icon name="ai" size={24} />
              </span>
              <div className="login-left-brand-text">
                <span className="login-left-brand-name">Smart Business</span>
                <span className="login-left-brand-tag">Management System</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="login-left-title">Secure Password Recovery</h1>
            <p className="login-left-desc">
              Protecting your account is our priority. Complete the secure recovery process to regain access to your Smart Business account.
            </p>

            {/* Steps */}
            <div className="recovery-steps">
              {STEPS.map((s, i) => (
                <div key={i} className="recovery-step" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                  <div className="recovery-step-indicator">
                    <span className="recovery-step-num">{s.num}</span>
                    {i < STEPS.length - 1 && <span className="recovery-step-line" />}
                  </div>
                  <div className="recovery-step-body">
                    <span className="recovery-step-title">{s.title}</span>
                    <span className="recovery-step-desc">{s.desc}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="recovery-divider" />

            {/* Trust badges */}
            <div className="recovery-trust">
              {TRUST.map((item, i) => (
                <div key={i} className="recovery-trust-item" style={{ animationDelay: `${0.7 + i * 0.08}s` }}>
                  <Icon name="check" size={14} className="recovery-trust-icon" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="login-right">
          <div className="login-card">
            <div className="login-head">
              <span className="login-card-logo">
                <Icon name="ai" size={22} />
              </span>
              <Typography variant="h2" className="login-title">
                {t('auth.forgotPassword')}
              </Typography>
              <p className="login-subtitle">
                {t('auth.forgotPasswordMessage')}
              </p>
            </div>

            {sent ? (
              <>
                <div className="forgot-success-icon">
                  <Icon name="check" size={40} />
                </div>
                <Typography variant="body" color="muted" className="forgot-success-text">
                  {t('auth.resetLinkSent', { email })}
                </Typography>
                <Button
                  variant="primary"
                  className="login-submit login-submit--glow"
                  onClick={() => navigate('/login', { replace: true })}
                >
                  {t('auth.backToSignIn')}
                </Button>
              </>
            ) : (
              <>
                {error && (
                  <Alert variant="danger" className="login-alert" role="alert">
                    {error}
                  </Alert>
                )}

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                  <div className="login-input-group">
                    <Icon name="search" size={16} className="login-input-icon" />
                    <input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      className="login-input"
                      autoComplete="email"
                    />
                  </div>
                  <Button type="submit" className="login-submit login-submit--glow">
                    {t('auth.sendResetLink')}
                  </Button>
                </form>

                <div className="login-footer">
                  <Link to="/login" className="login-link">
                    {t('auth.backToSignIn')}
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
