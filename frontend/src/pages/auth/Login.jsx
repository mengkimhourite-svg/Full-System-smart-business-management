import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Input from '../../components/common/Input.jsx';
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
      <div className="login-card">
        <div className="login-brand">
          <span className="login-logo">
            <Icon name="ai" size={24} />
          </span>
          <Typography variant="h3">Smart Business</Typography>
        </div>

        <div className="login-head">
          <Typography variant="h2" className="login-title">
            {t('auth.welcomeBack')}
          </Typography>
          <Typography variant="body" color="muted" className="login-subtitle">
            {t('auth.signInSubtitle')}
          </Typography>
        </div>

        {errors.form && (
          <Alert variant="danger" className="login-alert" role="alert">
            {errors.form}
          </Alert>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <Input
            label={t('common.field.email')}
            type="email"
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: '' }));
            }}
            error={errors.email}
            required
            autoComplete="email"
            disabled={loading}
          />

          <div className="login-password-field">
            <Input
              label={t('common.field.password')}
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              error={errors.password}
              required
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
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
            </button>
          </div>

          <div className="login-options">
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
            className="login-submit"
            disabled={loading}
          >
            {t('common.signIn')}
          </Button>
        </form>
      </div>
    </div>
  );
}
