import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/store', { replace: true });
  };

  return (
    <div className="store-page store-profile">
      <header className="store-page-head">
        <h1>My Profile</h1>
      </header>

      <Card>
        <div className="store-profile-head">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user?.name || 'User'} className="store-profile-avatar" />
          ) : (
            <span className="store-profile-avatar">
              <Icon name="customers" size={28} />
            </span>
          )}
          <div>
            <div className="store-profile-name">{user?.name}</div>
            <div className="store-profile-role">{user?.email}</div>
          </div>
        </div>
        <dl className="store-profile-fields">
          <div>
            <dt>Account type</dt>
            <dd>
              <Badge variant="secondary">{user?.role?.name || user?.role?.slug || 'Customer'}</Badge>
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user?.email}</dd>
          </div>
        </dl>
        <Button variant="outline" onClick={handleLogout}>
          Sign out
        </Button>
      </Card>
    </div>
  );
}
