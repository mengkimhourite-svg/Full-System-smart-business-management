import React, { memo } from 'react';
import { motion } from 'framer-motion';
import Icon from './Icon.jsx';

const PageHeader = memo(function PageHeader({ title, subtitle, actions, breadcrumbs, search, icon }) {
  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <Icon name={icon} size={24} className="text-white" />;
    }
    return icon;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative mb-6 p-5 rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl overflow-hidden"
    >
      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.02] via-transparent to-transparent pointer-events-none" />

      <div className="relative flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          {icon && (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
              {renderIcon()}
            </div>
          )}
          <div>
            <h1 className="text-[20px] font-bold text-white tracking-tight">{title}</h1>
            {subtitle && <p className="text-[13px] text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {search && (
            <div className="relative">
              <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={search.placeholder || 'Search...'}
                className="w-64 h-9 pl-9 pr-4 rounded-lg bg-white/[0.05] border border-white/[0.08] text-[13px] text-white placeholder-slate-400 focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08] transition-all duration-200"
                onChange={search.onChange}
                value={search.value}
              />
            </div>
          )}
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </div>
      </div>

      {/* Breadcrumbs */}
      {breadcrumbs && (
        <div className="relative mt-3 pt-3 border-t border-white/[0.04]">
          <div className="flex items-center gap-2 text-[12px]">
            {breadcrumbs.map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="text-slate-500">/</span>}
                {crumb.href ? (
                  <a
                    href={crumb.href}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {crumb.label}
                  </a>
                ) : (
                  <span className="text-white font-medium">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
});

export default PageHeader;
