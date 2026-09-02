import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useTranslation } from 'react-i18next';

export default function ServerError() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div className="auth-page">
      <div className="auth-particles">
        <div className="auth-orb auth-orb--blue" />
        <div className="auth-orb auth-orb--violet" />
        <div className="auth-orb auth-orb--pink" />
      </div>
      <div className="auth-card auth-card--narrow" style={{ position: 'relative', zIndex: 2 }}>
        <div className="auth-error-icon auth-error-icon--danger">
          <Icon name="alert" size={44} />
        </div>
        <Typography variant="h1" align="center" style={{ fontSize: '48px', fontWeight: 800, color: 'var(--color-text-primary)' }}>
          500
        </Typography>
        <Typography variant="h3" align="center">
          {t('auth.serverError')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.serverErrorMessage')}
        </Typography>
        <Button variant="primary" className="auth-submit" onClick={() => window.location.reload()} style={{ marginTop: 16 }}>
          {t('auth.tryAgain')}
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
