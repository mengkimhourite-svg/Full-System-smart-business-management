import React, { useState } from 'react';
import Icon from './Icon.jsx';

const INTERACTIVE = 'button, a, input, select, textarea, [data-no-drag]';

/**
 * Reusable vertical reordering list using native HTML5 drag & drop.
 *
 * - `items`:  [{ id, node }]
 * - `onReorder(orderedIds)`: called with the new id order after a drop or
 *   keyboard move.
 * - `enabled`: when false, items are static (no drag, no handles).
 *
 * A visible drag handle is shown while enabled, and ▲/▼ buttons provide a
 * keyboard- and touch-friendly alternative. Dragging never starts from
 * interactive elements (buttons, links, inputs, selects, textareas).
 */
export default function SortableGrid({ items, onReorder, enabled = false, className = '' }) {
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const ids = items.map((i) => i.id);

  const preventFromInteractive = (e) => {
    if (e.target.closest(INTERACTIVE)) {
      e.preventDefault();
      return true;
    }
    return false;
  };

  const handleDragStart = (e, id) => {
    if (preventFromInteractive(e)) return;
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== overId) setOverId(id);
  };

  const handleDrop = (e, id) => {
    e.preventDefault();
    const from = dragId ?? e.dataTransfer.getData('text/plain');
    setDragId(null);
    setOverId(null);
    if (from == null || String(from) === String(id)) return;
    const fromIndex = ids.indexOf(String(from));
    const toIndex = ids.indexOf(String(id));
    if (fromIndex === -1 || toIndex === -1) return;
    const next = [...ids];
    next.splice(toIndex, 0, next.splice(fromIndex, 1)[0]);
    onReorder(next);
  };

  const handleDragEnd = () => {
    setDragId(null);
    setOverId(null);
  };

  const move = (id, dir) => {
    const idx = ids.indexOf(id);
    const to = idx + dir;
    if (to < 0 || to >= ids.length) return;
    const next = [...ids];
    [next[idx], next[to]] = [next[to], next[idx]];
    onReorder(next);
  };

  return (
    <div className={`sortable-grid${enabled ? ' sortable-grid--enabled' : ''}${className ? ` ${className}` : ''}`}>
      {items.map((it) => {
        const isFirst = ids.indexOf(it.id) === 0;
        const isLast = ids.indexOf(it.id) === ids.length - 1;
        return (
          <div
            key={it.id}
            className={`sortable-item${dragId === it.id ? ' is-dragging' : ''}${
              overId === it.id && dragId !== it.id ? ' is-over' : ''
            }`}
            draggable={enabled}
            onDragStart={(e) => handleDragStart(e, it.id)}
            onDragOver={(e) => handleDragOver(e, it.id)}
            onDrop={(e) => handleDrop(e, it.id)}
            onDragEnd={handleDragEnd}
          >
            {enabled && (
              <span className="sortable-handle" aria-hidden="true" title="Drag to reorder">
                <Icon name="drag" size={16} />
              </span>
            )}
            {enabled && (
              <span className="sortable-move">
                <button
                  type="button"
                  className="sortable-move-btn"
                  onClick={() => move(it.id, -1)}
                  disabled={isFirst}
                  aria-label="Move widget up"
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="sortable-move-btn"
                  onClick={() => move(it.id, 1)}
                  disabled={isLast}
                  aria-label="Move widget down"
                >
                  ▼
                </button>
              </span>
            )}
            {it.node}
          </div>
        );
      })}
    </div>
  );
}
