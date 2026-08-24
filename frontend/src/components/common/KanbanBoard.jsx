import React, { useState } from 'react';

const INTERACTIVE = 'button, a, input, select, textarea, [data-no-drag]';

/**
 * Reusable Kanban board using native HTML5 drag & drop.
 *
 * - `columns`:  [{ id, title }]
 * - `items`:    [{ id, columnId, ... }]  (order in the array defines order
 *              within a column)
 * - `renderCard(item)`: node for a card
 * - `onMove(itemId, toColumnId, beforeItemId | null)`: fired after a drop.
 *   `beforeItemId` is the card the item was dropped onto (null = end of column).
 *
 * Dragging never starts from interactive elements. A column highlights while a
 * card hovers over it; the hovered card is marked as the drop target.
 */
export default function KanbanBoard({ columns, items, renderCard, onMove, emptyLabel }) {
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const [overItem, setOverItem] = useState(null);

  const preventFromInteractive = (e) => {
    if (e.target.closest(INTERACTIVE)) {
      e.preventDefault();
      return true;
    }
    return false;
  };

  const handleCardDragStart = (e, id) => {
    if (preventFromInteractive(e)) return;
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleCardDragOver = (e, colId, id) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setOverCol(colId);
    setOverItem(id);
  };

  const handleColDragOver = (e, colId) => {
    e.preventDefault();
    setOverCol(colId);
    setOverItem(null);
  };

  const commit = (e, colId, beforeId) => {
    e.preventDefault();
    const id = dragId ?? e.dataTransfer.getData('text/plain');
    setDragId(null);
    setOverCol(null);
    setOverItem(null);
    if (id == null) return;
    onMove(String(id), colId, beforeId);
  };

  return (
    <div className="kanban">
      {columns.map((col) => {
        const colItems = items.filter((i) => i.columnId === col.id);
        return (
          <div
            key={col.id}
            className={`kanban-col${overCol === col.id ? ' is-over' : ''}`}
            onDragOver={(e) => handleColDragOver(e, col.id)}
            onDrop={(e) => commit(e, col.id, overItem && overCol === col.id ? overItem : null)}
          >
            <div className="kanban-col-header">
              <span className="kanban-col-title">{col.title}</span>
              <span className="kanban-col-count">{colItems.length}</span>
            </div>

            <div className="kanban-cards">
              {colItems.length === 0 && (
                <div className="kanban-empty">{emptyLabel || 'No items'}</div>
              )}
              {colItems.map((item) => (
                <div
                  key={item.id}
                  className={`kanban-card${dragId === item.id ? ' is-dragging' : ''}${
                    overItem === item.id && overCol === col.id ? ' is-over' : ''
                  }`}
                  draggable
                  onDragStart={(e) => handleCardDragStart(e, item.id)}
                  onDragOver={(e) => handleCardDragOver(e, col.id, item.id)}
                  onDrop={(e) => commit(e, col.id, item.id)}
                >
                  {renderCard(item)}
                </div>
              ))}
            </div>
          </div>
        );
      }      )}
    </div>
  );
}

