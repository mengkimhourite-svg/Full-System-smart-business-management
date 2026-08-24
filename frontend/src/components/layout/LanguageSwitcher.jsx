import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { SUPPORTED_LANGUAGES } from '../../i18n/index.js';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const change = (code) => {
    if (code !== i18n.language) i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div className="language-switcher" ref={wrapRef}>
      <button
        type="button"
        className="language-switcher-trigger"
        aria-label={t('common.language')}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={t('common.language')}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="globe" size={18} />
        <span className="language-switcher-code">{current.code.toUpperCase()}</span>
        <Icon name="arrow-right" size={14} className="language-switcher-caret" />
      </button>

      {open && (
        <ul className="language-switcher-menu" role="listbox" aria-label={t('common.language')}>
          <li className="language-switcher-heading" role="presentation">
            {t('common.language')}
          </li>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const selected = lang.code === current.code;
            return (
              <li key={lang.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`language-switcher-option${selected ? ' is-selected' : ''}`}
                  onClick={() => change(lang.code)}
                >
                  <span className="language-switcher-native">{lang.native}</span>
                  <span className="language-switcher-label">{lang.label}</span>
                  {selected && <Icon name="check" size={16} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
