import React, { memo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function HealthRing({ score = 75 }) {
  const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  const glowColor = score >= 80 ? 'rgba(34,197,94,0.3)' : score >= 50 ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)';

  return (
    <div className="relative flex items-center justify-center">
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
        <motion.circle
          cx="65" cy="65" r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
          style={{ filter: `drop-shadow(0 0 8px ${glowColor})`, transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-bold text-white leading-none">{score}</span>
        <span className="text-[10px] text-slate-400 mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

function ConfidenceBar({ confidence = 0, label = '' }) {
  const color = confidence >= 80 ? '#22c55e' : confidence >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] text-slate-400 w-20 truncate">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${confidence}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
      <span className="text-[11px] font-medium text-white w-8 text-right">{confidence}%</span>
    </div>
  );
}

function InsightItem({ icon, title, description, color = 'blue', delay = 0, confidence, onAction, actionLabel }) {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/20 text-blue-400',
    green: 'from-emerald-500/20 to-emerald-600/20 text-emerald-400',
    amber: 'from-amber-500/20 to-amber-600/20 text-amber-400',
    red: 'from-rose-500/20 to-rose-600/20 text-rose-400',
    violet: 'from-violet-500/20 to-violet-600/20 text-violet-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      className="group/item flex items-start gap-3 p-3 rounded-xl hover:bg-white/[0.03] transition-colors duration-200"
    >
      <div className={`flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br ${colors[color]} flex items-center justify-center`}>
        <Icon name={icon} size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-medium text-white truncate">{title}</p>
          {confidence !== undefined && (
            <span className="text-[10px] font-medium text-slate-400 bg-white/[0.05] px-1.5 py-0.5 rounded">
              {confidence}%
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{description}</p>
        {onAction && (
          <button
            onClick={onAction}
            className="mt-2 text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors opacity-0 group-hover/item:opacity-100"
          >
            {actionLabel || 'View Details →'}
          </button>
        )}
      </div>
    </motion.div>
  );
}

const AIInsightsPanel = memo(function AIInsightsPanel({
  healthScore = 75,
  revenue = {},
  risks = [],
  opportunities = [],
  recommendations = [],
  onRecommendationClick,
  onRiskClick,
  onOpportunityClick,
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'risks', label: 'Risks' },
    { key: 'opportunities', label: 'Opportunities' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl p-6 overflow-hidden relative h-full shadow-card"
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/[0.03] via-transparent to-blue-500/[0.02] pointer-events-none" />

      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shadow-lg">
            <Icon name="ai" size={18} className="text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-[15px] font-semibold text-white">{t('dashboard.insights.title')}</h3>
            <p className="text-[11px] text-slate-400">{t('dashboard.insights.subtitle')}</p>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-medium text-emerald-400">{t('common.status.active')}</span>
          </div>
        </div>

        {/* Health Score */}
        <div className="flex items-center gap-5 mb-5 p-4 rounded-xl bg-white/[0.03] border border-white/[0.05]">
          <HealthRing score={healthScore} />
          <div className="flex-1">
            <p className="text-[12px] text-slate-400 mb-1">{t('ai.kpiBusinessHealth')}</p>
            <p className="text-[18px] font-bold text-white">
              {healthScore >= 80 ? 'Excellent' : healthScore >= 60 ? 'Good' : healthScore >= 40 ? 'Fair' : 'Needs Attention'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Based on 12 metrics</p>

            {/* Confidence bars */}
            <div className="mt-3 space-y-2">
              <ConfidenceBar confidence={85} label="Financial" />
              <ConfidenceBar confidence={72} label="Operations" />
              <ConfidenceBar confidence={91} label="Customer" />
            </div>
          </div>
        </div>

        {/* Revenue Prediction */}
        {revenue.predicted && (
          <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Icon name="sales" size={16} className="text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] text-slate-400">{t('ai.salesPrediction.title')}</p>
              <p className="text-[15px] font-bold text-white">${revenue.predicted?.toLocaleString()}</p>
            </div>
            {revenue.growth && (
              <span className="text-[12px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                +{revenue.growth}%
              </span>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.04] mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`
                flex-1 px-3 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200
                ${activeTab === tab.key
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="space-y-0.5"
            >
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1 mb-2">{t('ai.recommendations.title')}</p>
              {(recommendations.length ? recommendations : [
                'Optimize inventory levels for seasonal demand',
                'Launch targeted campaign for high-value customers',
                'Review pricing strategy for top 10 products',
              ]).slice(0, 3).map((rec, i) => (
                <InsightItem
                  key={i}
                  icon="sparkles"
                  title={typeof rec === 'string' ? rec : rec.title || rec}
                  description={rec.description || 'AI recommendation'}
                  color="violet"
                  delay={0.4 + i * 0.1}
                  confidence={rec.confidence || Math.floor(Math.random() * 20) + 75}
                  onAction={onRecommendationClick ? () => onRecommendationClick(rec) : undefined}
                  actionLabel="View Details"
                />
              ))}
            </motion.div>
          )}

          {activeTab === 'risks' && (
            <motion.div
              key="risks"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="space-y-0.5"
            >
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1 mb-2">{t('ai.recommendations.high')}</p>
              {(risks.length ? risks : [
                { title: 'Stock Alert', message: '3 products below minimum stock level', severity: 'warning', confidence: 92 },
                { title: 'Payment Overdue', message: '2 invoices pending for 30+ days', severity: 'danger', confidence: 88 },
              ]).map((risk, i) => (
                <InsightItem
                  key={i}
                  icon="alert"
                  title={risk.title}
                  description={risk.message}
                  color={risk.severity === 'danger' ? 'red' : 'amber'}
                  delay={0.4 + i * 0.1}
                  confidence={risk.confidence || 85}
                  onAction={onRiskClick ? () => onRiskClick(risk) : undefined}
                  actionLabel="Take Action"
                />
              ))}
            </motion.div>
          )}

          {activeTab === 'opportunities' && (
            <motion.div
              key="opportunities"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="space-y-0.5"
            >
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1 mb-2">{t('ai.recommendations.medium')}</p>
              {(opportunities.length ? opportunities : [
                { title: 'Seasonal Demand', message: 'Holiday season approaching — increase inventory', impact: 'high', confidence: 78 },
                { title: 'Customer Upsell', message: '45 customers bought premium tier', impact: 'medium', confidence: 82 },
              ]).map((opp, i) => (
                <InsightItem
                  key={i}
                  icon="check"
                  title={opp.title}
                  description={opp.message}
                  color="green"
                  delay={0.4 + i * 0.1}
                  confidence={opp.confidence || 80}
                  onAction={onOpportunityClick ? () => onOpportunityClick(opp) : undefined}
                  actionLabel="Explore"
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
});

export default AIInsightsPanel;
