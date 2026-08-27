import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import AiParticles from '../../components/ai/AiParticles.jsx';
import MouseGlow from '../../components/common/MouseGlow.jsx';
import { resetPassword } from '../../services/authApi.js';
import { ApiError } from '../../services/http.js';
import { useTranslation } from 'react-i18next';

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const email = location.state?.email;

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate('/forgot-password', { replace: true });
    }
  }, [email, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || password.length < 8) {
      setError(t('validation.passwordMin', { min: 8 }));
      return;
    }
    if (password !== confirm) {
      setError(t('validation.passwordsMatch'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPassword({ email, password, password_confirmation: confirm });
      setSuccess(true);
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

  if (!email) return null;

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
        {/* Left panel */}
        <div className="login-left">
          <div className="login-left-content">
            <div className="login-left-brand">
              <span className="login-left-logo">
                <Icon name="ai" size={24} />
              </span>
              <div className="login-left-brand-text">
                <span className="login-left-brand-name">Smart Business</span>
                <span className="login-left-brand-tag">Management System</span>
              </div>
            </div>

            <h1 className="login-left-title">Create Your New Password</h1>
            <p className="login-left-desc">
              Choose a strong password to secure your account. Make sure it's at least 8 characters long and includes a mix of letters and numbers.
            </p>

            <div className="recovery-steps">
              <div className="recovery-step" style={{ animationDelay: '0.3s' }}>
                <div className="recovery-step-indicator">
                  <span className="recovery-step-num">01</span>
                  <span className="recovery-step-line" />
                </div>
                <div className="recovery-step-body">
                  <span className="recovery-step-title">Email Verified</span>
                  <span className="recovery-step-desc">Your identity has been confirmed.</span>
                </div>
              </div>
              <div className="recovery-step" style={{ animationDelay: '0.42s' }}>
                <div className="recovery-step-indicator">
                  <span className="recovery-step-num">02</span>
                  <span className="recovery-step-line" />
                </div>
                <div className="recovery-step-body">
                  <span className="recovery-step-title">Set New Password</span>
                  <span className="recovery-step-desc">Enter a strong new password below.</span>
                </div>
              </div>
              <div className="recovery-step" style={{ animationDelay: '0.54s' }}>
                <div className="recovery-step-indicator">
                  <span className="recovery-step-num">03</span>
                </div>
                <div className="recovery-step-body">
                  <span className="recovery-step-title">Sign In</span>
                  <span className="recovery-step-desc">Log in with your new password.</span>
                </div>
              </div>
            </div>

            <div className="recovery-divider" />

            <div className="recovery-trust">
              <div className="recovery-trust-item" style={{ animationDelay: '0.7s' }}>
                <Icon name="check" size={14} className="recovery-trust-icon" />
                <span>Secure Password Hashing</span>
              </div>
              <div className="recovery-trust-item" style={{ animationDelay: '0.78s' }}>
                <Icon name="check" size={14} className="recovery-trust-icon" />
                <span>Instant Update</span>
              </div>
              <div className="recovery-trust-item" style={{ animationDelay: '0.86s' }}>
                <Icon name="check" size={14} className="recovery-trust-icon" />
                <span>No Email Required</span>
              </div>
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
                {success ? t('auth.passwordUpdated') : t('auth.setNewPassword')}
              </Typography>
              <p className="login-subtitle">
                {success ? t('auth.passwordUpdatedMessage') : t('auth.setNewPasswordMessage')}
              </p>
            </div>

            {success ? (
              <div className="forgot-success-content">
                <div className="forgot-success-icon">
                  <Icon name="check" size={40} />
                </div>
                <Typography variant="body" color="muted" className="forgot-success-text">
                  {t('auth.passwordResetSuccess')}
                </Typography>
                <Button
                  variant="primary"
                  className="login-submit login-submit--glow"
                  onClick={() => navigate('/login', { replace: true })}
                >
                  {t('auth.backToSignIn')}
                </Button>
              </div>
            ) : (
              <>
                {error && (
                  <Alert variant="danger" className="login-alert" role="alert">
                    {error}
                  </Alert>
                )}

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                  <div className="login-input-group">
                    <Icon name="eye" size={16} className="login-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="New password (min 8 characters)"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      className="login-input"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={loading}
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  </div>

                  <div className="login-input-group">
                    <Icon name="eye" size={16} className="login-input-icon" />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Confirm new password"
                      value={confirm}
                      onChange={(e) => {
                        setConfirm(e.target.value);
                        if (error) setError('');
                      }}
                      className="login-input"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowConfirm((v) => !v)}
                      disabled={loading}
                    >
                      <Icon name={showConfirm ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  </div>

                  <Button type="submit" className="login-submit login-submit--glow" loading={loading} disabled={loading}>
                    {t('auth.resetPassword')}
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
