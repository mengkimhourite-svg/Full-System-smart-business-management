import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getRecommendations } from '../../services/aiApi.js';

export default function Recommendations() {
  const navigate = useNavigate();
  const { data, loading } = useAsync(() => getRecommendations(), []);

  const items = Array.isArray(data) ? data : [];

  return (
    <div>
      <PageHeader
        title="Business Recommendations"
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      <Card title="Recommended Actions" description="Generated from your live business metrics">
        {loading ? (
          <Loading variant="block" />
        ) : items.length === 0 ? (
          <Alert variant="success">No outstanding recommendations — your business looks healthy.</Alert>
        ) : (
          <ul className="recommendation-list">
            {items.map((rec, i) => (
              <li key={i} className="recommendation-item">
                <span className="recommendation-icon">
                  <Icon name="check" size={18} />
                </span>
                <Typography variant="body">{rec}</Typography>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
