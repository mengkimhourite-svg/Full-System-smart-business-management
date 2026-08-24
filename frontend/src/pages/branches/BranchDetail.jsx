import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getBranch } from '../../services/branchApi.js';
import { formatDate } from '../../utils/format.js';

export default function BranchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: branch, loading, error } = useAsync(() => getBranch(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!branch) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title="Branch not found"
        description="This branch may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/branches')}>Back to Branches</Button>}
      />
    );
  }

  if (error) {
    return <Alert variant="danger">{error.message || 'Failed to load branch.'}</Alert>;
  }

  return (
    <div>
      <PageHeader
        title={branch.name}
        description={branch.location || 'No location provided'}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Badge variant={branch.status === 'active' ? 'success' : 'neutral'}>{branch.status}</Badge>
            <Button variant="outline" onClick={() => navigate('/branches')}>
              Back
            </Button>
            <Button onClick={() => navigate(`/branches/${branch.id}/edit`)}>Edit</Button>
          </div>
        }
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card title="Branch Information">
            <div className="info-grid">
              <div className="info-row">
                <span className="info-row-label">Name</span>
                <span className="info-row-value">{branch.name}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Status</span>
                <span className="info-row-value">
                  <Badge variant={branch.status === 'active' ? 'success' : 'neutral'}>
                    {branch.status}
                  </Badge>
                </span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Location</span>
                <span className="info-row-value">{branch.location || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Business</span>
                <span className="info-row-value">{branch.business?.name || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Contact Name</span>
                <span className="info-row-value">{branch.contact_name || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Phone</span>
                <span className="info-row-value">{branch.phone || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Email</span>
                <span className="info-row-value">{branch.email || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-row-label">Created</span>
                <span className="info-row-value">{formatDate(branch.created_at)}</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Related Users">
            <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
              Users assigned to this branch are managed from the Users module. Use the link below to
              view all staff members.
            </p>
            <div style={{ marginTop: 'var(--space-3)' }}>
              <Button variant="outline" onClick={() => navigate('/admin/users')}>
                Go to Users
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
