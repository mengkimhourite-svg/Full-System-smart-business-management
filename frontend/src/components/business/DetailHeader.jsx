import React from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../common/Icon.jsx';
import Button from '../common/Button.jsx';
import StatusBadge from './StatusBadge.jsx';

/* Standard header for detail pages: back button, title, optional status badge,
   subtitle, and action area. */
export default function DetailHeader({ title, subtitle, status, backTo, actions }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (backTo) navigate(backTo);
    else navigate(-1);
  };

  return (
    <div className="detail-header">
      <button type="button" className="detail-back" onClick={goBack} aria-label="Go back">
        <Icon name="arrow-left" size={20} />
      </button>
      <div className="detail-header-text">
        <div className="detail-header-title-row">
          <h1 className="page-title">{title}</h1>
          {status && <StatusBadge status={status} />}
        </div>
        {subtitle && <p className="page-description">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
