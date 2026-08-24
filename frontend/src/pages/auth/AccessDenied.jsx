import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTranslation } from 'react-i18next';

export default function AccessDenied() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t } = useTranslation();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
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

        <div style={{ textAlign: 'center', margin: 'var(--space-2) 0 var(--space-4)' }}>
          <Icon name="close" size={48} />
        </div>

        <Typography variant="h3" align="center">
          {t('auth.accessDeniedTitle')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.accessDeniedMessage')}
        </Typography>

        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
          <Button
            variant="primary"
            className="login-submit"
            onClick={() => navigate('/dashboard', { replace: true })}
          >
            {t('auth.backToDashboard')}
          </Button>
          <Button variant="ghost" className="login-submit" onClick={handleLogout}>
            {t('common.logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
