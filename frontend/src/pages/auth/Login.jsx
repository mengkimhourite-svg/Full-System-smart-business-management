import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ApiError } from '../../services/http.js';
import { homePathFor } from '../../utils/rbac.js';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorMessageFor(err, t) {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 401: return t('auth.errorInvalidCredentials');
      case 403: return t('auth.errorAccessDenied');
      case 422: return err.message || t('auth.errorCheckInput');
      case 429: return t('auth.errorTooManyAttempts');
      case 0: return t('auth.errorNetwork');
      default: return t('auth.errorSomethingWrong');
    }
  }
  return t('auth.errorSomethingWrong');
}

function MouseGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    const el = glowRef.current;
    if (!el) return;
    let raf;
    let mx = 0, my = 0, cx = 0, cy = 0;

    const onMove = (e) => { mx = e.clientX; my = e.clientY; };
    const animate = () => {
      cx += (mx - cx) * 0.06;
      cy += (my - cy) * 0.06;
      el.style.transform = `translate(${cx - 175}px, ${cy - 175}px)`;
      raf = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', onMove);
    raf = requestAnimationFrame(animate);
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={glowRef} className="auth-mouse-glow" />;
}

function FloatingOrbs() {
  return (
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
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '', form: '' });
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = { email: '', password: '', form: '' };
    if (!email.trim()) next.email = t('validation.emailRequired');
    else if (!EMAIL_RE.test(email.trim())) next.email = t('validation.email');
    if (!password) next.password = t('validation.passwordRequired');
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (next.email || next.password) return;

    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password, remember });
      const from = location.state?.from?.pathname;
      navigate(from && from !== '/login' ? from : homePathFor(user?.role?.slug), { replace: true });
    } catch (err) {
      setErrors((prev) => ({ ...prev, form: errorMessageFor(err, t) }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <MouseGlow />
      <FloatingOrbs />

      <div className="auth-container">
        {/* Left panel — Branding & Features */}
        <div className="auth-left">
          <div className="auth-left-content">
            {/* Brand */}
            <div className="auth-left-brand">
              <span className="auth-left-logo">
                <Icon name="ai" size={24} />
              </span>
              <div className="auth-left-brand-text">
                <span className="auth-left-brand-name">{t('common.appName')}</span>
                <span className="auth-left-brand-tag">{t('auth.brandTag')}</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="auth-left-title">
              {t('auth.heroTitle1')}<br />
              <span>{t('auth.heroTitle2')}</span>
            </h1>
            <p className="auth-left-desc">{t('auth.heroDesc')}</p>

            {/* KPI Preview */}
            <div className="auth-kpi-row">
              <div className="auth-kpi-card">
                <div className="auth-kpi-icon" style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
                  <Icon name="sales" size={16} />
                </div>
                <div className="auth-kpi-info">
                  <span className="auth-kpi-label">{t('auth.kpiRevenue')}</span>
                  <span className="auth-kpi-value">$24,500</span>
                </div>
              </div>
              <div className="auth-kpi-card">
                <div className="auth-kpi-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                  <Icon name="cart" size={16} />
                </div>
                <div className="auth-kpi-info">
                  <span className="auth-kpi-label">{t('auth.kpiOrders')}</span>
                  <span className="auth-kpi-value">1,245</span>
                </div>
              </div>
              <div className="auth-kpi-card">
                <div className="auth-kpi-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                  <Icon name="customers" size={16} />
                </div>
                <div className="auth-kpi-info">
                  <span className="auth-kpi-label">{t('auth.kpiCustomers')}</span>
                  <span className="auth-kpi-value">387</span>
                </div>
              </div>
              <div className="auth-kpi-card">
                <div className="auth-kpi-icon" style={{ background: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}>
                  <Icon name="products" size={16} />
                </div>
                <div className="auth-kpi-info">
                  <span className="auth-kpi-label">{t('auth.kpiProducts')}</span>
                  <span className="auth-kpi-value">532</span>
                </div>
              </div>
            </div>

            {/* AI Badge */}
            <div className="auth-ai-badge">
              <span className="auth-ai-badge-icon">&#10024;</span>
              <span className="auth-ai-badge-text">{t('auth.aiBadge')}</span>
              <span className="auth-ai-badge-dot" />
            </div>
          </div>
        </div>

        {/* Right panel — Sign in form */}
        <div className="auth-right">
          <div className="auth-card">
            <div className="auth-head">
              <span className="auth-card-logo">
                <Icon name="ai" size={22} />
              </span>
              <Typography variant="h2" className="auth-title">
                {t('auth.signInSection')}
              </Typography>
              <p className="auth-subtitle">{t('auth.welcomeBackDesc')}</p>
            </div>

            {errors.form && (
              <Alert variant="danger" className="auth-alert" role="alert">
                {errors.form}
              </Alert>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {/* Email */}
              <div className="auth-input-group" style={{ animationDelay: '0.15s' }}>
                <Icon name="search" size={16} className="auth-input-icon" />
                <input
                  type="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  className="auth-input"
                  autoComplete="email"
                  disabled={loading}
                />
                {errors.email && <span className="auth-input-error">{errors.email}</span>}
              </div>

              {/* Password */}
              <div className="auth-input-group" style={{ animationDelay: '0.25s' }}>
                <Icon name="eye" size={16} className="auth-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                  }}
                  className="auth-input"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={loading}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                </button>
                {errors.password && <span className="auth-input-error">{errors.password}</span>}
              </div>

              {/* Options */}
              <div className="auth-options">
                <label className="auth-remember">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    disabled={loading}
                  />
                  <span>{t('auth.rememberMe')}</span>
                </label>
                <Link to="/forgot-password" className="auth-link" tabIndex={loading ? -1 : 0}>
                  {t('auth.forgotPassword')}
                </Link>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="auth-submit"
                disabled={loading}
                style={{ animationDelay: '0.35s' }}
              >
                {t('common.signIn')}
              </Button>
            </form>

            {/* Footer */}
            <div className="auth-footer">
              <p className="auth-access-text">
                {t('auth.needAccess')}{' '}
                <Link to="/contact" className="auth-link">{t('auth.contactAdmin')}</Link>
              </p>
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
