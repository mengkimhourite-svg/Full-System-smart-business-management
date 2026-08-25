import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import AiParticles from '../../components/ai/AiParticles.jsx';
import MouseGlow from '../../components/common/MouseGlow.jsx';
import { useTranslation } from 'react-i18next';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!password || password.length < 8) {
      setError(t('validation.passwordMin'));
      return;
    }
    if (password !== confirm) {
      setError(t('validation.passwordsMatch'));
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

      <div className="login-card login-card--auth">
        <div className="login-brand login-brand--glow">
          <span className="login-logo login-logo--shimmer">
            <Icon name="ai" size={24} />
          </span>
          <Typography variant="h2">Smart Business</Typography>
        </div>

        {sent ? (
          <>
            <Typography variant="h3" align="center">
              {t('auth.passwordUpdated')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.passwordUpdatedMessage')}
            </Typography>
            <Button variant="primary" className="login-submit login-submit--glow" onClick={() => navigate('/login', { replace: true })}>
              {t('auth.backToSignIn')}
            </Button>
          </>
        ) : (
          <>
            <Typography variant="h3" align="center">
              {t('auth.setNewPassword')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.setNewPasswordMessage')}
            </Typography>

            {error && (
              <Alert variant="danger" className="login-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <Input
                label={t('auth.newPassword')}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={setPassword}
                required
                autoComplete="new-password"
              />
              <Input
                label={t('common.form.confirmPassword')}
                type="password"
                placeholder="••••••••"
                value={confirm}
                onChange={setConfirm}
                required
                autoComplete="new-password"
              />
              <Button type="submit" className="login-submit login-submit--glow">
                {t('auth.resetPassword')}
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
