import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import AiShowcase from '../../components/ai/AiShowcase.jsx';
import AiParticles from '../../components/ai/AiParticles.jsx';
import MouseGlow from '../../components/common/MouseGlow.jsx';
import { ApiError } from '../../services/http.js';
import { homePathFor } from '../../utils/rbac.js';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorMessageFor(err, t) {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 401:
        return t('auth.errorInvalidCredentials');
      case 403:
        return t('auth.errorAccessDenied');
      case 422:
        return err.message || t('auth.errorCheckInput');
      case 429:
        return t('auth.errorTooManyAttempts');
      case 0:
        return t('auth.errorNetwork');
      default:
        return t('auth.errorSomethingWrong');
    }
  }
  return t('auth.errorSomethingWrong');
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
        {/* Left panel — Brand, Dashboard Preview & Features */}
        <div className="login-left">
          <div className="login-left-content">
            {/* Logo & Brand */}
            <div className="login-left-brand">
              <span className="login-left-logo">
                <Icon name="ai" size={28} />
              </span>
              <div className="login-left-brand-text">
                <span className="login-left-brand-name">{t('common.appName')}</span>
                <span className="login-left-brand-tag">{t('auth.brandTag')}</span>
              </div>
            </div>

            <h1 className="login-left-title">
              {t('auth.heroTitle1')}<br />{t('auth.heroTitle2')}
            </h1>
            <p className="login-left-desc">
              {t('auth.heroDesc')}
            </p>

            {/* Dashboard Preview Cards */}
            <div className="login-dashboard-preview">
              <div className="login-kpi-row">
                <div className="login-kpi-card" style={{ animationDelay: '0s' }}>
                  <div className="login-kpi-icon" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e' }}>
                    <Icon name="sales" size={16} />
                  </div>
                  <div className="login-kpi-info">
                    <span className="login-kpi-label">{t('auth.kpiRevenue')}</span>
                    <span className="login-kpi-value">$24,500</span>
                  </div>
                </div>
                <div className="login-kpi-card" style={{ animationDelay: '0.1s' }}>
                  <div className="login-kpi-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
                    <Icon name="cart" size={16} />
                  </div>
                  <div className="login-kpi-info">
                    <span className="login-kpi-label">{t('auth.kpiOrders')}</span>
                    <span className="login-kpi-value">1,245</span>
                  </div>
                </div>
                <div className="login-kpi-card" style={{ animationDelay: '0.2s' }}>
                  <div className="login-kpi-icon" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}>
                    <Icon name="customers" size={16} />
                  </div>
                  <div className="login-kpi-info">
                    <span className="login-kpi-label">{t('auth.kpiCustomers')}</span>
                    <span className="login-kpi-value">387</span>
                  </div>
                </div>
                <div className="login-kpi-card" style={{ animationDelay: '0.3s' }}>
                  <div className="login-kpi-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                    <Icon name="products" size={16} />
                  </div>
                  <div className="login-kpi-info">
                    <span className="login-kpi-label">{t('auth.kpiProducts')}</span>
                    <span className="login-kpi-value">532</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Powered Badge */}
            <div className="login-ai-badge" style={{ animationDelay: '0.4s' }}>
              <span className="login-ai-badge-icon">&#10024;</span>
              <span className="login-ai-badge-text">{t('auth.aiBadge')}</span>
              <span className="login-ai-badge-dot" />
            </div>

            {/* Dynamic AI Showcase */}
            <AiShowcase />
          </div>
        </div>

        {/* Right panel — Sign in form */}
        <div className="login-right">
          <div className="login-card">
            <div className="login-head login-anim" style={{ animationDelay: '0.1s' }}>
              <span className="login-card-logo">
                <Icon name="ai" size={22} />
              </span>
              <Typography variant="h2" className="login-title">
                {t('auth.signInSection')}
              </Typography>
              <p className="login-subtitle">
                {t('auth.welcomeBackDesc')}
              </p>
            </div>

            {errors.form && (
              <Alert variant="danger" className="login-alert" role="alert">
                {errors.form}
              </Alert>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="login-input-group login-anim" style={{ animationDelay: '0.2s' }}>
                <Icon name="search" size={16} className="login-input-icon" />
                <input
                  type="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  className="login-input"
                  autoComplete="email"
                  disabled={loading}
                />
                {errors.email && <span className="login-input-error">{errors.email}</span>}
              </div>

              <div className="login-input-group login-anim" style={{ animationDelay: '0.3s' }}>
                <Icon name="eye" size={16} className="login-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                  }}
                  className="login-input"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={loading}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                </button>
                {errors.password && <span className="login-input-error">{errors.password}</span>}
              </div>

              <div className="login-options login-anim" style={{ animationDelay: '0.4s' }}>
                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    disabled={loading}
                  />
                  <span>{t('auth.rememberMe')}</span>
                </label>
                <Link to="/forgot-password" className="login-link" tabIndex={loading ? -1 : 0}>
                  {t('auth.forgotPassword')}
                </Link>
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="login-submit login-anim"
                disabled={loading}
                style={{ animationDelay: '0.5s' }}
              >
                {t('common.signIn')}
              </Button>
            </form>

            <div className="login-footer login-anim" style={{ animationDelay: '0.6s' }}>
              <p className="login-access-text">
                {t('auth.needAccess')} <Link to="/contact" className="login-link">{t('auth.contactAdmin')}</Link>
              </p>
            </div>

            <div className="login-security login-anim" style={{ animationDelay: '0.7s' }}>
              <span className="login-security-item">
                <Icon name="eye" size={14} /> {t('auth.sslSecured')}
              </span>
              <span className="login-security-item">
                <Icon name="check" size={14} /> {t('auth.enterpriseSecurity')}
              </span>
              <span className="login-security-item">
                <Icon name="globe" size={14} /> {t('auth.cloudPowered')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
