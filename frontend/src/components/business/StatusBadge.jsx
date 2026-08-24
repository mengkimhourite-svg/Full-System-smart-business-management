import React from 'react';
import { useTranslation } from 'react-i18next';
import Badge from '../common/Badge.jsx';
import { statusVariant } from '../../utils/format.js';

/* Thin wrapper around Badge that maps a raw status string to its semantic
   variant, so detail pages don't repeat the mapping everywhere. */
export default function StatusBadge({ status, ...rest }) {
  const { t } = useTranslation();

  const normalized = String(status ?? '')
    .toLowerCase()
    .replace(/\s+/g, '');
  const fallback = String(status ?? '').toUpperCase();
  const label = t(`common.status.${normalized}`, fallback);

  return (
    <Badge variant={statusVariant(status)} {...rest}>
      {label}
    </Badge>
  );
}
