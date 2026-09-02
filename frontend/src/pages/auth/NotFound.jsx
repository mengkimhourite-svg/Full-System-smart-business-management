import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div className="auth-page">
      <div className="auth-particles">
        <div className="auth-orb auth-orb--blue" />
        <div className="auth-orb auth-orb--cyan" />
        <div className="auth-orb auth-orb--violet" />
      </div>
      <div className="auth-card auth-card--narrow" style={{ position: 'relative', zIndex: 2 }}>
        <div className="auth-error-icon auth-error-icon--info">
          <Icon name="alert" size={44} />
        </div>
        <Typography variant="h1" align="center" style={{ fontSize: '48px', fontWeight: 800, color: 'var(--color-text-primary)' }}>
          404
        </Typography>
        <Typography variant="h3" align="center">
          {t('auth.pageNotFound')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.pageNotFoundMessage')}
        </Typography>
        <Button variant="primary" className="auth-submit" onClick={() => navigate('/dashboard', { replace: true })} style={{ marginTop: 16 }}>
          {t('auth.backToDashboard')}
        </Button>
        <Typography variant="body" color="muted" align="center" style={{ marginTop: 16 }}>
          <Link to="/" className="auth-link">
            {t('auth.goHome')}
          </Link>
        </Typography>
      </div>
    </div>
  );
}
