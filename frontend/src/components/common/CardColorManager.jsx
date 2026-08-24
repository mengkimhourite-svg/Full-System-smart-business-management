import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Button from './Button.jsx';
import IconButton from './actions/IconButton.jsx';
import ColorPicker from './ColorPicker.jsx';
import ConfirmDialog from './actions/ConfirmDialog.jsx';
import { useCardCustomization } from '../../context/CardCustomizationContext.jsx';
import { useCardI18n, CARD_REGISTRY } from '../../hooks/useCardI18n.js';
import { useTheme } from '../../hooks/useTheme.js';
import { isLowContrast } from '../../utils/colorUtils.js';

const DEFAULT_ACCENT = '#2D4A9E';
const FONT_ROLES = ['title', 'value', 'secondary', 'trend'];
const SURFACE = { light: '#FFFFFF', dark: '#131C2E' };

/* Card Colors manager: a popover listing every real dashboard card, grouped by
   section. Each row offers a card-color swatch, a font-color control and a
   reset. Font colors support a per-role Auto / custom switch. */
export default function CardColorManager() {
  const { getCard, setCardColor, setFontColor, resetCard, resetAll } = useCardCustomization();
  const { lang, setLang, t, cardLabel } = useCardI18n();
  const { theme } = useTheme();

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(null); // { id, kind: 'color'|'font' }
  const [picker, setPicker] = useState(null); // { id, target }
  const [confirmReset, setConfirmReset] = useState(false);

  const popoverRef = useRef(null);

  // Close on outside click (whole popover) and Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDocPointer = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
        setExpanded(null);
        setPicker(null);
      } else if (
        // Click inside popover but outside an open picker -> close just the picker.
        picker &&
        !e.target.closest('.color-picker') &&
        !e.target.closest('[data-swatch]')
      ) {
        setPicker(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (picker) setPicker(null);
        else if (expanded) setExpanded(null);
        else {
          setOpen(false);
        }
      }
    };
    document.addEventListener('pointerdown', onDocPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, picker, expanded]);

  const surface = SURFACE[theme] || SURFACE.light;

  const toggleColor = (id) => {
    setExpanded({ id, kind: 'color' });
    setPicker((p) => (p && p.id === id && p.target === 'card' ? null : { id, target: 'card' }));
  };
  const toggleFont = (id) => {
    setExpanded({ id, kind: 'font' });
    setPicker(null);
  };
  const toggleFontRole = (id, role) => {
    setExpanded({ id, kind: 'font' });
    setPicker((p) => (p && p.id === id && p.target === role ? null : { id, target: role }));
  };

  return (
    <div className="card-colors" ref={popoverRef}>
      <Button
        variant="outline"
        size="md"
        leftIcon={<Icon name="palette" size={18} />}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {t('cardColors')}
      </Button>

      {open && (
        <div className="card-colors__popover" role="dialog" aria-label={t('cardColors')}>
          <div className="card-colors__head">
            <span className="card-colors__title">{t('cardColors')}</span>
            <div className="card-colors__lang" role="group" aria-label={t('language')}>
              <button
                type="button"
                className={`card-colors__lang-btn${lang === 'en' ? ' is-active' : ''}`}
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
              >
                EN
              </button>
              <button
                type="button"
                className={`card-colors__lang-btn${lang === 'km' ? ' is-active' : ''}`}
                onClick={() => setLang('km')}
                aria-pressed={lang === 'km'}
              >
                ខ្មែរ
              </button>
            </div>
          </div>

          <div className="card-colors__body">
            {CARD_REGISTRY.map((group) => (
              <section className="card-colors__group" key={group.groupEn}>
                <h4 className="card-colors__group-title">{t(group.groupEn)}</h4>
                {group.cards.map((card) => {
                  const cust = getCard(card.id);
                  const color = cust.cardColor || DEFAULT_ACCENT;
                  const isExpanded = expanded && expanded.id === card.id;
                  return (
                    <div className="card-colors__card" key={card.id}>
                      <div className="card-colors__row">
                        <button
                          type="button"
                          className="card-colors__swatch"
                          data-swatch
                          style={{ backgroundColor: cust.cardColor || 'var(--color-border-strong)' }}
                          onClick={() => toggleColor(card.id)}
                          aria-label={`${t('openColorPicker')}: ${cardLabel(card)}`}
                        >
                          {!cust.cardColor && <span className="card-colors__swatch-auto" aria-hidden="true" />}
                        </button>

                        <span className="card-colors__name">{cardLabel(card)}</span>

                        <button
                          type="button"
                          className={`card-colors__font-btn${isExpanded && expanded.kind === 'font' ? ' is-active' : ''}`}
                          onClick={() => toggleFont(card.id)}
                          aria-label={`${t('openFontPanel')}: ${cardLabel(card)}`}
                          title={t('fontColor')}
                        >
                          <Icon name="type" size={16} />
                        </button>

                        <IconButton
                          icon="refresh"
                          label={t('resetCard')}
                          size="sm"
                          variant="subtle"
                          onClick={() => resetCard(card.id)}
                        />
                      </div>

                      {isExpanded && expanded.kind === 'color' && (
                        <div className="card-colors__editor">
                          <p className="card-colors__editor-label">
                            {t('cardColor')} — {cardLabel(card)}
                          </p>
                          {picker && picker.id === card.id && picker.target === 'card' && (
                            <ColorPicker
                              value={cust.cardColor || DEFAULT_ACCENT}
                              onChange={(hex) => setCardColor(card.id, hex)}
                              onReset={() => setCardColor(card.id, null)}
                              resetLabel={t('resetPicker')}
                              t={t}
                              ariaLabel={`${t('cardColor')}: ${cardLabel(card)}`}
                            />
                          )}
                        </div>
                      )}

                      {isExpanded && expanded.kind === 'font' && (
                        <div className="card-colors__editor">
                          <p className="card-colors__editor-label">
                            {t('fontColor')} — {cardLabel(card)}
                          </p>
                          <p className="card-colors__font-hint">{t('fontHint')}</p>
                          <div className="card-colors__font-rows">
                            {FONT_ROLES.map((role) => {
                              const current = cust.font[role];
                              const isAuto = current === 'auto';
                              const swatchColor = isAuto ? 'var(--color-border-strong)' : current;
                              const low = !isAuto && isLowContrast(current, surface, role === 'value');
                              return (
                                <div className="card-colors__font-row" key={role}>
                                  <span className="card-colors__font-role">{t(role)}</span>
                                  <button
                                    type="button"
                                    className={`card-colors__auto-pill${isAuto ? ' is-active' : ''}`}
                                    onClick={() => setFontColor(card.id, role, 'auto')}
                                    aria-pressed={isAuto}
                                  >
                                    {t('auto')}
                                  </button>
                                  <button
                                    type="button"
                                    className="card-colors__swatch card-colors__swatch--sm"
                                    data-swatch
                                    style={{ backgroundColor: swatchColor }}
                                    onClick={() => {
                                      if (isAuto) setFontColor(card.id, role, DEFAULT_ACCENT);
                                      toggleFontRole(card.id, role);
                                    }}
                                    aria-label={`${t('fontFor')}: ${t(role)}`}
                                  >
                                    {isAuto && <span className="card-colors__swatch-auto" aria-hidden="true" />}
                                  </button>
                                  {picker && picker.id === card.id && picker.target === role && (
                                    <div className="card-colors__font-picker">
                                      <ColorPicker
                                        value={isAuto ? DEFAULT_ACCENT : current}
                                        onChange={(hex) => setFontColor(card.id, role, hex)}
                                        onReset={() => setFontColor(card.id, role, 'auto')}
                                        resetLabel={t('auto')}
                                        t={t}
                                        ariaLabel={`${t('fontFor')}: ${t(role)}`}
                                      />
                                    </div>
                                  )}
                                  {low && (
                                    <span className="card-colors__warn" role="alert">
                                      {t('lowContrast')}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </div>

          <div className="card-colors__foot">
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
              {t('resetAll')}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title={t('resetAllTitle')}
        message={t('resetAllMessage')}
        confirmLabel={t('confirmReset')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAll();
          setConfirmReset(false);
          setExpanded(null);
          setPicker(null);
        }}
      />
    </div>
  );
}
