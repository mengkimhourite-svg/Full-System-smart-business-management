import React from 'react';
import Typography from '../components/common/Typography.jsx';
import Card from '../components/common/Card.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Icon from '../components/common/Icon.jsx';

/* Generic placeholder used for routes not yet implemented (business / AI
   modules). It demonstrates the shell works without building module logic. */
export default function Placeholder({ title = 'Coming soon', icon = 'settings' }) {
  return (
    <div className="placeholder-page">
      <Typography variant="h1">{title}</Typography>
      <Typography variant="body" color="muted" className="placeholder-subtitle">
        This section is part of the application shell.
      </Typography>

      <Card className="placeholder-card">
        <EmptyState
          icon={<Icon name={icon} size={36} />}
          title={`${title} module`}
          description="This module will be implemented in a later phase. The layout, navigation, and authentication are already in place."
        />
      </Card>
    </div>
  );
}
