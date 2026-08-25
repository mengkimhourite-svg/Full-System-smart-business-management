import React, { useState, useEffect } from 'react';
import Icon from '../common/Icon.jsx';
import { getSalesForecast, getCustomerAnalysis, getRecommendations } from '../../services/aiApi.js';

const STEPS = [
  {
    id: 'sales',
    icon: 'reports',
    color: '#3b82f6',
    glow: 'rgba(59, 130, 246, 0.15)',
    step: '01',
    title: 'Sales Prediction',
    desc: 'Forecast future sales & revenue growth',
    fallback: '$37,500 projected',
  },
  {
    id: 'analytics',
    icon: 'dashboard',
    color: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.15)',
    step: '02',
    title: 'Smart Analytics',
    desc: 'KPI monitoring & performance insights',
    fallback: '12 metrics tracked',
  },
  {
    id: 'assistant',
    icon: 'sparkles',
    color: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.15)',
    step: '03',
    title: 'Business Assistant',
    desc: 'AI chatbot & smart recommendations',
    fallback: '3 insights ready',
  },
];

export default function AiShowcase() {
  const [data, setData] = useState({ sales: null, analytics: null, assistant: null });
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [sales, analytics, assistant] = await Promise.all([
          getSalesForecast().catch(() => null),
          getCustomerAnalysis().catch(() => null),
          getRecommendations().catch(() => null),
        ]);
        if (!cancelled) setData({ sales, analytics, assistant });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const getMetric = (s) => {
    if (loading) return 'Analyzing...';
    if (s.id === 'sales' && data.sales) {
      const rev = data.sales.forecast?.[data.sales.forecast.length - 1];
      return rev ? `$${rev.toLocaleString()} projected` : s.fallback;
    }
    if (s.id === 'analytics' && data.analytics) {
      const n = data.analytics.customers?.length;
      return n ? `${n} customers segmented` : s.fallback;
    }
    if (s.id === 'assistant' && data.assistant) {
      const count = Array.isArray(data.assistant) ? data.assistant.length : 0;
      return count ? `${count} insights ready` : s.fallback;
    }
    return s.fallback;
  };

  return (
    <div className="login-ai-showcase">
      {STEPS.map((s, i) => (
        <div
          key={s.id}
          className={`login-ai-step ${active === s.id ? 'login-ai-step--active' : ''}`}
          style={{
            '--step-color': s.color,
            '--step-glow': s.glow,
            animationDelay: `${0.5 + i * 0.1}s`,
          }}
          onMouseEnter={() => setActive(s.id)}
          onMouseLeave={() => setActive(null)}
        >
          <div className="login-ai-step-indicator">
            <span className="login-ai-step-num">{s.step}</span>
            {i < STEPS.length - 1 && <span className="login-ai-step-line" />}
          </div>
          <div className="login-ai-step-card">
            <div className="login-ai-step-icon">
              <Icon name={s.icon} size={18} />
            </div>
            <div className="login-ai-step-body">
              <span className="login-ai-step-title">{s.title}</span>
              <span className="login-ai-step-desc">{s.desc}</span>
              <span className="login-ai-step-metric">{loading ? '...' : getMetric(s)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
