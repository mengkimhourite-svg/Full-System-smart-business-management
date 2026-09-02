import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import { resetPassword } from '../../services/authApi.js';
import { ApiError } from '../../services/http.js';
import { useTranslation } from 'react-i18next';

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

  const strength = useMemo(() => getPasswordStrength(password), [password]);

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
              {t('auth.resetTitle')}<br />
              <span>Securely</span>
            </h1>
            <p className="auth-left-desc">
              {t('auth.resetDesc')}
            </p>

            {/* Steps — show completed state when success */}
            <div className="auth-recovery-steps">
              {[
                { num: '01', title: t('auth.stepEmailVerified'), desc: t('auth.stepEmailVerifiedDesc'), done: true },
                { num: '02', title: t('auth.stepSetPassword'), desc: t('auth.stepSetPasswordDesc'), done: success },
                { num: '03', title: t('auth.stepSignIn'), desc: t('auth.stepSignInDesc'), done: false },
              ].map((s, i) => (
                <div key={i} className="auth-recovery-step" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                  <div className="auth-recovery-step-indicator">
                    <span className={`auth-recovery-step-num ${s.done ? 'active' : ''}`}>
                      {s.done ? <Icon name="check" size={16} /> : s.num}
                    </span>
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
              {[
                { key: 'auth.secureHashing', icon: 'check' },
                { key: 'auth.instantUpdate', icon: 'check' },
                { key: 'auth.noEmailRequired', icon: 'check' },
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
                {success ? t('auth.passwordUpdated') : t('auth.setNewPassword')}
              </Typography>
              <p className="auth-subtitle">
                {success ? t('auth.passwordUpdatedMessage') : t('auth.setNewPasswordMessage')}
              </p>
            </div>

            {success ? (
              <div className="auth-success">
                <div className="auth-success-icon">
                  <Icon name="check" size={40} />
                </div>
                <Typography variant="body" color="muted" className="auth-success-text">
                  {t('auth.passwordResetSuccess')}
                </Typography>
                <Button
                  variant="primary"
                  className="auth-submit auth-submit--glow"
                  onClick={() => navigate('/login', { replace: true })}
                >
                  {t('auth.backToSignIn')}
                </Button>
              </div>
            ) : (
              <>
                {error && (
                  <Alert variant="danger" className="auth-alert" role="alert">
                    {error}
                  </Alert>
                )}

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                  {/* New Password */}
                  <div className="auth-input-group">
                    <Icon name="eye" size={16} className="auth-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('auth.newPasswordPlaceholder')}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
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

                    {/* Strength Meter */}
                    {password && (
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
                  <div className="auth-input-group">
                    <Icon name="check" size={16} className="auth-input-icon" />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      placeholder={t('auth.confirmPasswordPlaceholder')}
                      value={confirm}
                      onChange={(e) => {
                        setConfirm(e.target.value);
                        if (error) setError('');
                      }}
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
                  </div>

                  <Button
                    type="submit"
                    className="auth-submit auth-submit--glow"
                    loading={loading}
                    disabled={loading}
                  >
                    {t('auth.resetPassword')}
                  </Button>
                </form>

                <div className="auth-footer">
                  <Link to="/login" className="auth-link">
                    {t('auth.backToSignIn')}
                  </Link>
                </div>
              </>
            )}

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
