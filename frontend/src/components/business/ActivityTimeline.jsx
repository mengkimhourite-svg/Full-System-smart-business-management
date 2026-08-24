import React from 'react';

/* Vertical timeline used for order status and customer activity. */
export default function ActivityTimeline({ items = [] }) {
  return (
    <ul className="timeline">
      {items.map((item, i) => {
        const variant = item.variant || 'neutral';
        return (
          <li className={`timeline-item timeline-${variant}`} key={i}>
            <span className="timeline-dot" aria-hidden="true" />
            <div className="timeline-content">
              <div className="timeline-label">{item.label}</div>
              {item.description && <div className="timeline-desc">{item.description}</div>}
              {item.date && <div className="timeline-date">{item.date}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
