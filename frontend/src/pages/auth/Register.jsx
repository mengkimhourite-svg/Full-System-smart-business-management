import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { register as apiRegister } from '../../services/authApi.js';
import { ApiError } from '../../services/http.js';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = t('validation.required', { field: t('common.field.name') });
    if (!form.email.trim()) e.email = t('validation.emailRequired');
    else if (!EMAIL_RE.test(form.email)) e.email = t('validation.email');
    if (!form.password) e.password = t('validation.passwordRequired');
    else if (form.password.length < 8) e.password = t('validation.passwordMin');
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
      navigate('/login', { state: { message: 'Account created. Please sign in.' } });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message || 'Registration failed. Please try again.'
          : 'Registration failed. Please try again.'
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
    <div className="login-page">
      <div className="login-container">
        {/* Left panel */}
        <div className="login-left">
          <div className="login-left-content">
            <span className="login-left-logo">
              <Icon name="ai" size={28} />
            </span>
            <h1 className="login-left-title">Welcome!</h1>
            <div className="login-left-divider" />
            <p className="login-left-desc">
              Create your account to start managing your business with smart tools and insights.
            </p>
          </div>
        </div>

        {/* Right panel */}
        <div className="login-right">
          <div className="login-card">
            <div className="login-head">
              <Typography variant="h2" className="login-title">
                {t('auth.createAccount')}
              </Typography>
            </div>

            {error && (
              <Alert variant="danger" className="login-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <Input
                label={t('common.field.name')}
                placeholder="Jane Doe"
                value={form.name}
                onChange={setField('name')}
                error={errors.name}
                required
                autoComplete="name"
                disabled={loading}
              />
              <Input
                label={t('common.field.email')}
                type="email"
                placeholder="admin@example.com"
                value={form.email}
                onChange={setField('email')}
                error={errors.email}
                required
                autoComplete="email"
                disabled={loading}
              />
              <Input
                label={t('common.field.password')}
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={setField('password')}
                error={errors.password}
                required
                autoComplete="new-password"
                disabled={loading}
              />
              <Button type="submit" loading={loading} className="login-submit" disabled={loading}>
                {t('auth.createAccount')}
              </Button>
            </form>

            <div className="login-footer">
              <Link to="/login" className="login-register-link">
                {t('auth.alreadyHaveAccount')} <span>{t('common.signIn')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
