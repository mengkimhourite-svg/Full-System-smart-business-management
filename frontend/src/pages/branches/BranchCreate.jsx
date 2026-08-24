import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import BranchForm from './BranchForm.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createBranch } from '../../services/branchApi.js';

export default function BranchCreate() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const { mutate: create, loading: saving } = useMutation(createBranch);

  const handleSubmit = async (payload) => {
    setError(null);
    try {
      await create(payload);
      navigate('/branches');
    } catch (err) {
      setError(err.message || 'Could not create branch.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Add Branch"
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-left" size={18} />} onClick={() => navigate('/branches')}>
            Back
          </Button>
        }
      />

      <Card>
        <BranchForm onSubmit={handleSubmit} submitting={saving} submitLabel="Create Branch" error={error} />
      </Card>
    </div>
  );
}
