import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Loading from '../../components/common/Loading.jsx';
import { useTranslation } from 'react-i18next';

// Real logout screen: calls the auth layer (which hits POST /v1/auth/logout
// in real mode) then returns the user to the login page. No fake auth.
export default function Logout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await logout();
      } catch {
        /* session is cleared regardless of server response */
      }
      if (active) navigate('/login', { replace: true });
    })();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  return <Loading label={t('auth.signingOut')} />;
}
