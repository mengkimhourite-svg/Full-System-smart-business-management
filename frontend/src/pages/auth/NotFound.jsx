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
    <div className="login-page">
      <div className="login-card login-card--narrow">
        <div className="auth-error-icon">
          <Icon name="alert" size={44} />
        </div>
        <Typography variant="h1" align="center">
          404
        </Typography>
        <Typography variant="h3" align="center">
          {t('auth.pageNotFound')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.pageNotFoundMessage')}
        </Typography>
        <Button variant="primary" className="login-submit" onClick={() => navigate('/dashboard', { replace: true })}>
          {t('auth.backToDashboard')}
        </Button>
        <Typography variant="body" color="muted" align="center">
          <Link to="/" className="login-link">
            {t('auth.goHome')}
          </Link>
        </Typography>
      </div>
    </div>
  );
}
