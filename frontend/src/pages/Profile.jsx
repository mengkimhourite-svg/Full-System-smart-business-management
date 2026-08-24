import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import Icon from '../components/common/Icon.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const permissions = user?.role?.permissions || [];
  const permissionLabels = permissions.map((p) => (typeof p === 'string' ? p : p.slug));

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <PageHeader title="My Profile"  />

      <div className="profile-page">
        <Card className="profile-card">
          <div className="profile-card-head">
            <span className="profile-avatar profile-avatar--lg" aria-hidden="true">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </span>
            <div>
              <div className="profile-card-name">{user?.name || 'User'}</div>
              <div className="profile-card-role">{user?.role?.name || user?.role?.slug || 'Member'}</div>
            </div>
          </div>
          <dl className="profile-fields">
            <div>
              <dt>Email</dt>
              <dd>{user?.email || '—'}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>
                <Badge variant="secondary">{user?.role?.name || '—'}</Badge>
              </dd>
            </div>
            {user?.branch && (
              <div>
                <dt>Branch</dt>
                <dd>{user.branch}</dd>
              </div>
            )}
          </dl>
          <Button variant="outline" leftIcon={<Icon name="logout" size={18} />} onClick={handleLogout}>
            Sign out
          </Button>
        </Card>

        <Card title="Permissions" description="What this account can do in the system.">
          {permissionLabels.length === 0 ? (
            <p className="muted">No specific permissions assigned.</p>
          ) : (
            <div className="permission-grid">
              {permissionLabels.map((p) => (
                <span key={p} className="permission-item">
                  {p}
                </span>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
