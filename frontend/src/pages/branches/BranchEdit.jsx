import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import BranchForm from './BranchForm.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useMutation } from '../../hooks/useAsync.js';
import { getBranch, updateBranch } from '../../services/branchApi.js';

export default function BranchEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: branch, loading, error: loadError } = useAsync(() => getBranch(id), [id]);
  const [initialValues, setInitialValues] = useState(null);
  const [error, setError] = useState(null);

  const { mutate: update, loading: saving } = useMutation(updateBranch);

  useEffect(() => {
    if (branch) {
      setInitialValues({
        name: branch.name,
        location: branch.location || '',
        phone: branch.phone || '',
        contact_name: branch.contact_name || '',
        email: branch.email || '',
        status: branch.status,
        business: branch.business?.name || '',
      });
    }
  }, [branch]);

  const handleSubmit = async (payload) => {
    setError(null);
    try {
      await update(id, payload);
      navigate('/branches');
    } catch (err) {
      setError(err.message || 'Could not update branch.');
    }
  };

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

  if (loadError) {
    return <Alert variant="danger">{loadError.message || 'Failed to load branch.'}</Alert>;
  }

  return (
    <div>
      <PageHeader
        title="Edit Branch"
        description={branch.name}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Badge variant={branch.status === 'active' ? 'success' : 'neutral'}>{branch.status}</Badge>
            <Button variant="outline" onClick={() => navigate('/branches')}>
              Back
            </Button>
          </div>
        }
      />

      <Card>
        {initialValues && (
          <BranchForm
            initialValues={initialValues}
            onSubmit={handleSubmit}
            submitting={saving}
            submitLabel="Save Changes"
            error={error}
          />
        )}
      </Card>
    </div>
  );
}
