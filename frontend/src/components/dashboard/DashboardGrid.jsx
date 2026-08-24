import React, { useEffect, useRef, useState } from 'react';
import DashboardWidget from './DashboardWidget.jsx';
import DropIndicator from './DropIndicator.jsx';

const DRAG_THRESHOLD = 6; // px of movement before a drag actually starts

/* Reusable, dependency-free grid for reordering dashboard widgets.
 *
 * Props:
 *   - items:    [{ id, label, span, node }]  (order defines render order)
 *   - onReorder(orderedIds): fired with the new id order after a drop/keyboard move
 *   - variant:  'kpi' | 'main'  (controls responsive column counts)
 *   - disabled: when true, no handle / drag interaction (e.g. while loading)
 *
 * Behaviour:
 *   - No customize mode. Handles appear only on hover/focus.
 *   - Dragging starts only from the handle (pointer or keyboard), so card
 *     content (buttons, links, charts, tables) is never hijacked.
 *   - Touch: the handle uses touch-action:none so dragging starts from it
 *     without breaking normal page scrolling elsewhere.
 *   - A live drop indicator shows where the widget will land; the dragged
 *     widget follows the pointer as a subtle floating preview.
 */
export default function DashboardGrid({ items, onReorder, variant = 'main', ariaLabel, disabled = false }) {
  const [dragId, setDragId] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [preview, setPreview] = useState(null);

  const containerRef = useRef(null);
  const handleRefs = useRef({});
  const itemsRef = useRef(items);
  const onReorderRef = useRef(onReorder);
  const dragRef = useRef(null);
  const moveHandlerRef = useRef(null);
  const upHandlerRef = useRef(null);

  itemsRef.current = items;
  onReorderRef.current = onReorder;

  const getItem = (id) => itemsRef.current.find((it) => it.id === id);

  useEffect(() => {
    const computeOverIndex = (clientX, clientY, draggedId) => {
      const list = itemsRef.current.map((i) => i.id).filter((id) => id !== draggedId);
      const els = containerRef.current?.querySelectorAll('.dashboard-grid__item');
      let best = null;
      els?.forEach((el) => {
        if (el.dataset.id === draggedId) return;
        if (el.classList.contains('dashboard-grid__indicator')) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        if (!best || dist < best.dist) best = { id: el.dataset.id, rect: r, dist };
      });
      if (!best) return list.length;
      const idx = list.indexOf(best.id);
      const horizontal = best.rect.width >= best.rect.height;
      const before = horizontal
        ? clientX < best.rect.left + best.rect.width / 2
        : clientY < best.rect.top + best.rect.height / 2;
      return before ? idx : idx + 1;
    };

    const buildOrder = (draggedId, over) => {
      const list = itemsRef.current.map((i) => i.id).filter((id) => id !== draggedId);
      const oi = over == null ? list.length : over;
      const next = [...list];
      next.splice(oi, 0, draggedId);
      return next;
    };

    const handleMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.moved) {
        const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (dist < DRAG_THRESHOLD) return;
        d.moved = true;
        setDragId(d.id);
        setPreview({
          width: d.width,
          height: d.height,
          offsetX: d.offsetX,
          offsetY: d.offsetY,
          x: e.clientX,
          y: e.clientY,
        });
        document.body.classList.add('is-dragging-widget');
      }
      const oi = computeOverIndex(e.clientX, e.clientY, d.id);
      d.overIndex = oi;
      setOverIndex(oi);
      setPreview((p) => (p ? { ...p, x: e.clientX, y: e.clientY } : p));
      e.preventDefault();
    };

    const handleUp = () => {
      const d = dragRef.current;
      window.removeEventListener('pointermove', moveHandlerRef.current);
      window.removeEventListener('pointerup', upHandlerRef.current);
      window.removeEventListener('pointercancel', upHandlerRef.current);
      document.body.classList.remove('is-dragging-widget');
      if (d && d.moved) {
        onReorderRef.current(buildOrder(d.id, d.overIndex));
      }
      dragRef.current = null;
      setDragId(null);
      setOverIndex(null);
      setPreview(null);
    };

    moveHandlerRef.current = handleMove;
    upHandlerRef.current = handleUp;
  }, []);

  const beginDrag = (e, item) => {
    if (disabled) return;
    if (e.button != null && e.button !== 0) return;
    if (dragRef.current) return;
    const handleEl = e.currentTarget;
    const itemEl = handleEl.closest('.dashboard-grid__item');
    if (!itemEl) return;
    const rect = itemEl.getBoundingClientRect();
    dragRef.current = {
      id: item.id,
      span: item.span,
      width: rect.width,
      height: rect.height,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      overIndex: null,
    };
    window.addEventListener('pointermove', moveHandlerRef.current);
    window.addEventListener('pointerup', upHandlerRef.current);
    window.addEventListener('pointercancel', upHandlerRef.current);
  };

  const handleKey = (e, id) => {
    if (disabled) return;
    const order = itemsRef.current.map((i) => i.id);
    const idx = order.indexOf(id);
    let to = null;
    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        to = idx - 1;
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        to = idx + 1;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = order.length - 1;
        break;
      default:
        return;
    }
    if (to == null || to < 0 || to >= order.length) return;
    e.preventDefault();
    const next = [...order];
    [next[idx], next[to]] = [next[to], next[idx]];
    onReorderRef.current(next);
  };

  // Build the display order: base list (excluding the dragged widget) with a
  // placeholder dropped in at the current hover index.
  const baseIds = items.map((it) => it.id).filter((id) => id !== dragId);
  const displayItems = [];
  baseIds.forEach((id, i) => {
    if (overIndex === i) displayItems.push({ placeholder: true });
    const it = getItem(id);
    if (it) displayItems.push(it);
  });
  if (overIndex === baseIds.length) displayItems.push({ placeholder: true });

  const dragged = dragId ? getItem(dragId) : null;

  return (
    <>
      <div
        ref={containerRef}
        className={`dashboard-grid dashboard-grid--${variant}`}
        role="list"
        aria-label={ariaLabel}
      >
        {displayItems.map((it) =>
          it.placeholder ? (
            <DropIndicator
              key="__placeholder"
              span={dragRef.current?.span ?? 1}
              height={preview?.height}
            />
          ) : (
            <DashboardWidget
              key={it.id}
              id={it.id}
              label={it.label}
              span={it.span}
              node={it.node}
              disabled={disabled}
              onHandlePointerDown={beginDrag}
              onHandleKeyDown={handleKey}
              registerHandle={(el) => {
                handleRefs.current[it.id] = el;
              }}
            />
          )
        )}
      </div>

      {dragged && preview && (
        <div
          className="dashboard-drag-preview"
          style={{
            left: preview.x - preview.offsetX,
            top: preview.y - preview.offsetY,
            width: preview.width,
            height: preview.height,
          }}
        >
          {dragged.node}
        </div>
      )}
    </>
  );
}
