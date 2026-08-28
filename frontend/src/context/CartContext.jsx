import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Lightweight, localStorage-backed shopping cart for the customer storefront.
// Holds a flat list of items keyed by product SKU. This is purely client state
// for the shopping experience; it is converted into a real order at checkout
// via the orders API. No mock data is used in real API mode.
const CartContext = createContext(null);

const STORAGE_KEY = 'sbs_cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore storage failures */
    }
  }, [items]);

  const addItem = (product, qty = 1) =>
    setItems((prev) => {
      const existing = prev.find((x) => x.sku === product.sku);
      if (existing) {
        return prev.map((x) => (x.sku === product.sku ? { ...x, qty: x.qty + qty } : x));
      }
      return [
        ...prev,
        {
          sku: product.sku,
          name: product.name,
          price: product.price,
          category: product.category,
          image_url: product.image_url || null,
          image: product.image || null,
          qty,
        },
      ];
    });

  const setQty = (sku, qty) =>
    setItems((prev) =>
      qty <= 0 ? prev.filter((x) => x.sku !== sku) : prev.map((x) => (x.sku === sku ? { ...x, qty } : x))
    );

  const removeItem = (sku) => setItems((prev) => prev.filter((x) => x.sku !== sku));

  const clear = () => setItems([]);

  const count = useMemo(() => items.reduce((s, x) => s + x.qty, 0), [items]);
  const subtotal = useMemo(() => items.reduce((s, x) => s + x.qty * Number(x.price || 0), 0), [items]);

  const value = { items, addItem, setQty, removeItem, clear, count, subtotal };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
