import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  defaultCardState,
  loadCardCustomization,
  saveCardCustomization,
  clearCardCustomization,
} from '../services/cardCustomization.js';

const CardCustomizationContext = createContext(null);

const FONT_ROLES = ['title', 'value', 'secondary', 'trend'];

// Provides a single source of truth for per-card appearance customizations and
// persists changes to localStorage immediately (live preview + persistence).
export function CardCustomizationProvider({ children }) {
  const [data, setData] = useState({});
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    const initial = loadCardCustomization();
    setData(initial);
    setLoaded(true);
  }, []);

  // Debounced persistence so dragging the hue slider doesn't thrash storage.
  useEffect(() => {
    if (!loaded) return undefined;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCardCustomization(data), 150);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [data, loaded]);

  // Merge persisted (or default) state for a given card id.
  const getCard = useCallback(
    (id) => {
      const stored = data[id];
      if (!stored) return defaultCardState();
      return {
        cardColor: stored.cardColor ?? null,
        font: { ...defaultCardState().font, ...(stored.font || {}) },
      };
    },
    [data]
  );

  const setCardColor = useCallback((id, hex) => {
    setData((prev) => {
      const current = prev[id] || defaultCardState();
      const next = { ...current, cardColor: hex || null };
      return prune(id, next, prev);
    });
  }, []);

  const setFontColor = useCallback((id, role, value) => {
    if (!FONT_ROLES.includes(role)) return;
    setData((prev) => {
      const current = prev[id] || defaultCardState();
      const next = {
        ...current,
        font: { ...(current.font || defaultCardState().font), [role]: value },
      };
      return prune(id, next, prev);
    });
  }, []);

  const resetCard = useCallback((id) => {
    setData((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    setData({});
    clearCardCustomization();
  }, []);

  const value = useMemo(
    () => ({ loaded, getCard, setCardColor, setFontColor, resetCard, resetAll }),
    [loaded, getCard, setCardColor, setFontColor, resetCard, resetAll]
  );

  return (
    <CardCustomizationContext.Provider value={value}>
      {children}
    </CardCustomizationContext.Provider>
  );
}

// Keep storage lean: if a card's state equals the default, remove the key
// entirely so storage stays small and future role additions don't inherit junk.
function prune(id, next, prev) {
  const def = defaultCardState();
  const isDefault =
    !next.cardColor &&
    FONT_ROLES.every((r) => (next.font?.[r] ?? 'auto') === 'auto');
  if (isDefault) {
    const out = { ...prev };
    delete out[id];
    return out;
  }
  return { ...prev, [id]: next };
}

export function useCardCustomization() {
  const ctx = useContext(CardCustomizationContext);
  if (!ctx) {
    // Safe no-op fallback so StatCards render normally outside the provider.
    return {
      loaded: true,
      getCard: () => defaultCardState(),
      setCardColor: () => {},
      setFontColor: () => {},
      resetCard: () => {},
      resetAll: () => {},
    };
  }
  return ctx;
}
