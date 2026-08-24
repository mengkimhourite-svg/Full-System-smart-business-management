import React, { useEffect, useId, useRef, useState } from 'react';
import {
  hexToHsv,
  hsvToHex,
  hexToRgb,
  rgbToHex,
  isValidHex,
  normalizeHex,
} from '../../utils/colorUtils.js';

/* Self-contained, accessible color picker.
   - Saturation/Value gradient (pointer + keyboard)
   - Hue slider (range input)
   - R / G / B number inputs
   - HEX text input
   - Live preview swatch
   - Reset button (restores the original value)

   The picker closes itself when a click lands outside its own bounds, so it can
   be embedded inline next to the swatch it controls. */

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export default function ColorPicker({
  value = '#2D4A9E',
  onChange,
  onReset,
  resetLabel = 'Reset',
  showReset = true,
  t = (k) => k,
  ariaLabel = 'Color picker',
}) {
  const safeValue = isValidHex(value) ? value : '#2D4A9E';
  const [hsv, setHsv] = useState(() => hexToHsv(safeValue));
  const [hexDraft, setHexDraft] = useState(safeValue);
  const [rgbDraft, setRgbDraft] = useState(() => hexToRgb(safeValue));
  const [hexError, setHexError] = useState(false);

  const ref = useRef(null);
  const gradientRef = useRef(null);
  const draggingRef = useRef(false);

  const baseId = useId();
  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const hueColor = hsvToHex(hsv.h, 1, 1);

  // Sync internal state when the controlled value changes externally.
  useEffect(() => {
    const next = hexToHsv(safeValue);
    setHsv(next);
    setHexDraft(safeValue);
    setRgbDraft(hexToRgb(safeValue));
  }, [safeValue]);

  useEffect(() => {
    if (!ref.current) return undefined;
    const onDocPointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        // outside click — let the parent decide; we just stop dragging.
        draggingRef.current = false;
      }
    };
    document.addEventListener('pointerdown', onDocPointer);
    return () => document.removeEventListener('pointerdown', onDocPointer);
  }, []);

  const commit = (nextHsv) => {
    const hex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    setHsv(nextHsv);
    setHexDraft(hex);
    setRgbDraft(hexToRgb(hex));
    onChange?.(hex);
  };

  const updateHue = (h) => commit({ ...hsv, h: clamp(Math.round(h), 0, 359) });
  const updateSvFromEvent = (clientX, clientY) => {
    const el = gradientRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    commit({ ...hsv, s, v });
  };

  const onGradientPointerDown = (e) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateSvFromEvent(e.clientX, e.clientY);
  };
  const onGradientPointerMove = (e) => {
    if (!draggingRef.current) return;
    updateSvFromEvent(e.clientX, e.clientY);
  };
  const onGradientPointerUp = () => {
    draggingRef.current = false;
  };
  const onGradientKeyDown = (e) => {
    const step = e.shiftKey ? 0.1 : 0.03;
    let { s, v } = hsv;
    if (e.key === 'ArrowLeft') s = clamp(s - step, 0, 1);
    else if (e.key === 'ArrowRight') s = clamp(s + step, 0, 1);
    else if (e.key === 'ArrowUp') v = clamp(v + step, 0, 1);
    else if (e.key === 'ArrowDown') v = clamp(v - step, 0, 1);
    else return;
    e.preventDefault();
    commit({ ...hsv, s, v });
  };

  const onHexChange = (raw) => {
    setHexDraft(raw);
    const norm = normalizeHex(raw);
    if (norm) {
      setHexError(false);
      const next = hexToHsv(norm);
      setHsv(next);
      setRgbDraft(hexToRgb(norm));
      onChange?.(norm);
    } else {
      setHexError(true);
    }
  };

  const onRgbChange = (channel, raw) => {
    const n = clamp(Number.isFinite(+raw) ? +raw : 0, 0, 255);
    const cur = hexToRgb(currentHex) || { r: 0, g: 0, b: 0 };
    const next = { ...cur, [channel]: n };
    const hex = rgbToHex(next.r, next.g, next.b);
    setRgbDraft(next);
    setHexDraft(hex);
    const nh = hexToHsv(hex);
    setHsv(nh);
    onChange?.(hex);
  };

  return (
    <div className="color-picker" ref={ref} role="group" aria-label={ariaLabel}>
      <div
        className="color-picker__gradient"
        ref={gradientRef}
        style={{
          backgroundColor: hueColor,
          backgroundImage:
            'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
        }}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(
          hsv.v * 100
        )}%`}
        onPointerDown={onGradientPointerDown}
        onPointerMove={onGradientPointerMove}
        onPointerUp={onGradientPointerUp}
        onKeyDown={onGradientKeyDown}
      >
        <span
          className="color-picker__thumb"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: currentHex,
          }}
          aria-hidden="true"
        />
      </div>

      <div className="color-picker__hue">
        <label htmlFor={`${baseId}-hue`} className="color-picker__label">
          {t('hue')}
        </label>
        <input
          id={`${baseId}-hue`}
          type="range"
          min={0}
          max={359}
          value={hsv.h}
          onChange={(e) => updateHue(e.target.value)}
          className="color-picker__hue-slider"
          aria-label={t('hue')}
          style={{
            background:
              'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
          }}
        />
      </div>

      <div className="color-picker__rgb">
        {[
          ['r', t('red')],
          ['g', t('green')],
          ['b', t('blue')],
        ].map(([ch, lbl]) => (
          <div className="color-picker__rgb-field" key={ch}>
            <label htmlFor={`${baseId}-${ch}`} className="color-picker__label">
              {lbl}
            </label>
            <input
              id={`${baseId}-${ch}`}
              type="number"
              min={0}
              max={255}
              value={rgbDraft[ch]}
              onChange={(e) => onRgbChange(ch, e.target.value)}
              className="color-picker__rgb-input"
              aria-label={lbl}
            />
          </div>
        ))}
      </div>

      <div className="color-picker__hex">
        <label htmlFor={`${baseId}-hex`} className="color-picker__label">
          {t('hex')}
        </label>
        <input
          id={`${baseId}-hex`}
          type="text"
          value={hexDraft}
          onChange={(e) => onHexChange(e.target.value)}
          className={`color-picker__hex-input${hexError ? ' is-error' : ''}`}
          aria-label={t('hex')}
          aria-invalid={hexError || undefined}
        />
        <span
          className="color-picker__preview"
          style={{ backgroundColor: isValidHex(hexDraft) ? hexDraft : currentHex }}
          aria-hidden="true"
          title={t('preview')}
        />
      </div>

      {showReset && (
        <button type="button" className="color-picker__reset" onClick={() => onReset?.()}>
          {resetLabel}
        </button>
      )}
    </div>
  );
}
