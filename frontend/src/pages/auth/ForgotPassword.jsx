import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useTranslation } from 'react-i18next';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password-reset request screen. No backend endpoint exists yet for this flow,
// so we present the standard "if an account exists, a link was sent" UX without
// faking a server call.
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
      <div className="login-card">
        <div className="login-brand">
          <span className="login-logo">
            <Icon name="ai" size={24} />
          </span>
          <Typography variant="h2">Smart Business</Typography>
        </div>

        {sent ? (
          <>
            <div style={{ textAlign: 'center', margin: 'var(--space-2) 0 var(--space-4)' }}>
              <Icon name="check" size={48} />
            </div>
            <Typography variant="h3" align="center">
              {t('auth.checkYourEmail')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.resetLinkSent', { email })}
            </Typography>
            <Button
              variant="primary"
              className="login-submit"
              onClick={() => navigate('/login', { replace: true })}
            >
              {t('auth.backToSignIn')}
            </Button>
          </>
        ) : (
          <>
            <Typography variant="h3" align="center">
              {t('auth.forgotPassword')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.forgotPasswordMessage')}
            </Typography>

            {error && (
              <Alert variant="danger" className="login-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <Input
                label={t('common.field.email')}
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={setEmail}
                required
                autoComplete="email"
              />
              <Button type="submit" className="login-submit">
                {t('auth.sendResetLink')}
              </Button>
            </form>

            <Typography variant="body" color="muted" align="center" className="login-alt-link">
              <Link to="/login" className="login-link">
                {t('auth.backToSignIn')}
              </Link>
            </Typography>
          </>
        )}
      </div>
    </div>
  );
}
