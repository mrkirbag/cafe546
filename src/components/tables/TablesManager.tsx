import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, LayoutGrid, Loader2, Move, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Alert, EmptyState, SkeletonGrid } from '@/components/ui/Feedback';
import Modal from '@/components/ui/Modal';
import { parseError } from '@/lib/api/parseError';
import type { TableStatus } from '@/lib/db/types';
import type { TableWithActiveOrder } from '@/lib/db/tables';
import { useTables } from '@/lib/hooks/queries/useTables';
import { queryKeys } from '@/lib/query/keys';
import { withAppProviders } from '@/lib/providers/withAppProviders';
import { panelNavigate } from '@/lib/navigation/panelNavigate';

import './TablesManager.css';

type FormMode = 'create' | 'edit';

type TableFormState = {
  number: string;
  capacity: string;
};

type TablesManagerProps = {
  isAdmin?: boolean;
  variant?: 'full' | 'dashboard';
};

const STATUS_LABELS: Record<TableStatus, string> = {
  libre: 'Libre',
  ocupada: 'Ocupada',
  limpieza: 'Por limpiar',
};

const STATUS_HINTS: Record<TableStatus, string> = {
  libre: 'Toca para abrir comanda',
  ocupada: 'Clientes en mesa · Ver comanda',
  limpieza: 'Toca aquí para limpiar',
};

const emptyForm: TableFormState = {
  number: '',
  capacity: '4',
};

type TablePosition = { x: number; y: number };

/** Paso de la cuadrícula de imantado, en % del plano. */
const SNAP_STEP = 2.5;

/** Debe coincidir con `min-width` de `.tables-floor__viewport` en el CSS. */
const FLOOR_MIN_WIDTH = 640;

/** Margen (px) entre las mesas de los extremos y el borde del plano recortado. */
const FLOOR_EDGE_GAP = 20;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function snap(value: number): number {
  return Math.round(value / SNAP_STEP) * SNAP_STEP;
}

function computeDefaultGridPosition(index: number, total: number): TablePosition {
  const cols = Math.min(Math.max(Math.ceil(Math.sqrt(total)), 3), 5);
  const rows = Math.max(Math.ceil(total / cols), 1);
  const col = index % cols;
  const row = Math.floor(index / cols);

  const xStep = cols > 1 ? 76 / (cols - 1) : 0;
  const yStep = rows > 1 ? 66 / (rows - 1) : 0;

  const x = cols === 1 ? 50 : 12 + col * xStep;
  const y = rows === 1 ? 50 : 17 + row * yStep;

  return {
    x: Math.round(clamp(x, 8, 92) * 10) / 10,
    y: Math.round(clamp(y, 10, 90) * 10) / 10,
  };
}

function resolveTablePositions(tables: TableWithActiveOrder[]): Record<string, TablePosition> {
  const result: Record<string, TablePosition> = {};
  tables.forEach((table, index) => {
    if (table.pos_x !== null && table.pos_y !== null) {
      result[table.id] = { x: table.pos_x, y: table.pos_y };
    } else {
      result[table.id] = computeDefaultGridPosition(index, tables.length);
    }
  });
  return result;
}

type DragSession = {
  id: string;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  floorWidth: number;
  floorHeight: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

function TablesManager({ isAdmin = false, variant = 'full' }: TablesManagerProps) {
  const queryClient = useQueryClient();
  const showAdminTools = isAdmin && variant === 'full';
  const { tables, isPending, error } = useTables();
  const [actingId, setActingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingTable, setEditingTable] = useState<TableWithActiveOrder | null>(null);
  const [form, setForm] = useState<TableFormState>(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [draftPositions, setDraftPositions] = useState<Record<string, TablePosition>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const floorRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);

  const resolvedPositions = useMemo(() => resolveTablePositions(tables), [tables]);

  useEffect(() => {
    if (!isEditingLayout) {
      setDraftPositions(resolvedPositions);
    }
  }, [isEditingLayout, resolvedPositions]);

  const activePositions = isEditingLayout ? draftPositions : resolvedPositions;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollWidth, setScrollWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setScrollWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [tables.length > 0, isPending]);

  /**
   * Recorte vertical del plano: en modo vista se muestra solo la franja ocupada
   * por las mesas; al editar se muestra el plano completo (16:9).
   */
  const floorCrop = useMemo(() => {
    if (scrollWidth <= 0 || tables.length === 0) return null;

    const canvasWidth = Math.max(scrollWidth, FLOOR_MIN_WIDTH);
    const canvasHeight = (canvasWidth * 9) / 16;

    if (isEditingLayout) {
      return { height: canvasHeight, offset: 0 };
    }

    const cardSize = clamp(canvasWidth * 0.105, 76, 112);
    const paddingPx = cardSize / 2 + FLOOR_EDGE_GAP;

    const ys = tables.map((table) => (activePositions[table.id]?.y ?? 50) / 100 * canvasHeight);
    const top = Math.max(0, Math.min(...ys) - paddingPx);
    const bottom = Math.min(canvasHeight, Math.max(...ys) + paddingPx);

    return { height: Math.max(bottom - top, cardSize + FLOOR_EDGE_GAP * 2), offset: top };
  }, [scrollWidth, tables, activePositions, isEditingLayout]);

  const statusCounts = useMemo(() => {
    return tables.reduce(
      (acc, table) => {
        acc[table.status] += 1;
        return acc;
      },
      { libre: 0, ocupada: 0, limpieza: 0 } as Record<TableStatus, number>,
    );
  }, [tables]);

  const saveMutation = useMutation({
    mutationFn: async ({
      mode,
      tableId,
      payload,
    }: {
      mode: FormMode;
      tableId?: string;
      payload: { number: string; capacity: number };
    }) => {
      const url = mode === 'edit' && tableId ? `/api/tables/${tableId}` : '/api/tables';
      const method = mode === 'edit' ? 'PATCH' : 'POST';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await parseError(response));
    },
    onSuccess: () => {
      closeForm();
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'No se pudo guardar la mesa');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/tables/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(await parseError(response));
    },
    onSuccess: () => {
      closeForm();
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'No se pudo eliminar la mesa');
    },
  });

  const openOrderMutation = useMutation({
    mutationFn: async (tableId: string) => {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: tableId }),
      });
      if (!response.ok) throw new Error(await parseError(response));
      return response.json() as Promise<{ order: { id: string } }>;
    },
    onMutate: (tableId) => {
      setActingId(tableId);
      setActionError('');
    },
    onSuccess: (data) => {
      void panelNavigate(`/panel/comandas/${data.order.id}`);
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'No se pudo abrir la comanda');
    },
    onSettled: () => setActingId(null),
  });

  const markFreeMutation = useMutation({
    mutationFn: async (tableId: string) => {
      const response = await fetch(`/api/tables/${tableId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'libre' }),
      });
      if (!response.ok) throw new Error(await parseError(response));
    },
    onMutate: (tableId) => {
      setActingId(tableId);
      setActionError('');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'No se pudo actualizar la mesa');
    },
    onSettled: () => setActingId(null),
  });

  const saveLayoutMutation = useMutation({
    mutationFn: async (positions: Array<{ id: string; pos_x: number; pos_y: number }>) => {
      const response = await fetch('/api/tables/layout', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ positions }),
      });
      if (!response.ok) throw new Error(await parseError(response));
    },
    onSuccess: () => {
      setIsEditingLayout(false);
      setDraggingId(null);
      dragRef.current = null;
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'No se pudo guardar el croquis');
    },
  });

  function startEditingLayout() {
    setActionError('');
    setDraftPositions(resolvedPositions);
    setIsEditingLayout(true);
  }

  function cancelEditingLayout() {
    setIsEditingLayout(false);
    setDraggingId(null);
    dragRef.current = null;
    setDraftPositions(resolvedPositions);
  }

  function handleSaveLayout() {
    const positions = tables.map((table) => {
      const pos = draftPositions[table.id] ?? resolvedPositions[table.id] ?? { x: 50, y: 50 };
      return {
        id: table.id,
        pos_x: pos.x,
        pos_y: pos.y,
      };
    });
    saveLayoutMutation.mutate(positions);
  }

  function handleCardPointerDown(tableId: string, event: React.PointerEvent<HTMLDivElement>) {
    if (!isEditingLayout) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const floorEl = floorRef.current;
    if (!floorEl) return;

    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);

    const floorRect = floorEl.getBoundingClientRect();
    const cardRect = event.currentTarget.getBoundingClientRect();
    const origin = draftPositions[tableId] ?? resolvedPositions[tableId] ?? { x: 50, y: 50 };

    const halfWidthPct = floorRect.width > 0 ? (cardRect.width / 2 / floorRect.width) * 100 : 8;
    const halfHeightPct = floorRect.height > 0 ? (cardRect.height / 2 / floorRect.height) * 100 : 10;

    dragRef.current = {
      id: tableId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: origin.x,
      originY: origin.y,
      floorWidth: Math.max(floorRect.width, 1),
      floorHeight: Math.max(floorRect.height, 1),
      minX: clamp(halfWidthPct, 4, 45),
      maxX: clamp(100 - halfWidthPct, 55, 96),
      minY: clamp(halfHeightPct, 6, 45),
      maxY: clamp(100 - halfHeightPct, 55, 94),
    };
    setDraggingId(tableId);
  }

  function handleCardPointerMove(tableId: string, event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!isEditingLayout || !drag || drag.id !== tableId) return;

    const dxPct = ((event.clientX - drag.startClientX) / drag.floorWidth) * 100;
    const dyPct = ((event.clientY - drag.startClientY) / drag.floorHeight) * 100;

    const nextX = clamp(snap(drag.originX + dxPct), drag.minX, drag.maxX);
    const nextY = clamp(snap(drag.originY + dyPct), drag.minY, drag.maxY);

    setDraftPositions((prev) => ({
      ...prev,
      [tableId]: { x: nextX, y: nextY },
    }));
  }

  function handleCardPointerUp(tableId: string) {
    if (dragRef.current?.id === tableId) {
      dragRef.current = null;
      setDraggingId(null);
    }
  }

  function arrangeInGrid() {
    const next: Record<string, TablePosition> = {};
    tables.forEach((table, index) => {
      next[table.id] = computeDefaultGridPosition(index, tables.length);
    });
    setDraftPositions(next);
  }

  function handleCardKeyDown(table: TableWithActiveOrder, event: React.KeyboardEvent<HTMLDivElement>) {
    if (!isEditingLayout) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleTableClick(table);
      }
      return;
    }

    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-SNAP_STEP, 0],
      ArrowRight: [SNAP_STEP, 0],
      ArrowUp: [0, -SNAP_STEP],
      ArrowDown: [0, SNAP_STEP],
    };
    const delta = deltas[event.key];
    if (!delta) return;

    event.preventDefault();
    setDraftPositions((prev) => {
      const current = prev[table.id] ?? resolvedPositions[table.id] ?? { x: 50, y: 50 };
      return {
        ...prev,
        [table.id]: {
          x: clamp(current.x + delta[0], 5, 95),
          y: clamp(current.y + delta[1], 8, 92),
        },
      };
    });
  }

  function openCreateForm() {
    setFormMode('create');
    setEditingTable(null);
    setForm(emptyForm);
    setActionError('');
  }

  function openEditForm(table: TableWithActiveOrder, event: React.MouseEvent) {
    event.stopPropagation();
    setFormMode('edit');
    setEditingTable(table);
    setForm({ number: table.number, capacity: String(table.capacity) });
    setActionError('');
  }

  function closeForm() {
    setFormMode(null);
    setEditingTable(null);
    setForm(emptyForm);
    setConfirmDeleteId(null);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    saveMutation.mutate({
      mode: formMode ?? 'create',
      tableId: editingTable?.id,
      payload: { number: form.number.trim(), capacity: Number(form.capacity) },
    });
  }

  function handleTableClick(table: TableWithActiveOrder) {
    if (isEditingLayout || actingId) return;

    if (table.status === 'libre') {
      openOrderMutation.mutate(table.id);
      return;
    }

    if (table.status === 'ocupada') {
      if (table.active_order_id) {
        void panelNavigate(`/panel/comandas/${table.active_order_id}`);
      } else {
        setActionError(`La mesa ${table.number} está ocupada pero no tiene comanda activa`);
      }
      return;
    }

    if (table.status === 'limpieza') {
      markFreeMutation.mutate(table.id);
    }
  }

  function handleDeleteClick(table: TableWithActiveOrder, event: React.MouseEvent) {
    event.stopPropagation();
    setConfirmDeleteId(table.id);
    setEditingTable(table);
  }

  const displayError =
    actionError ||
    (error instanceof Error ? error.message : error ? 'No se pudieron cargar las mesas' : '');

  const saving = saveMutation.isPending || deleteMutation.isPending;

  return (
    <div className="tables-manager">
      <div className="tables-manager__toolbar">
        <div className="tables-manager__legend" aria-label="Estados de mesa">
          {(Object.keys(STATUS_LABELS) as TableStatus[]).map((status) => (
            <span key={status} className="tables-manager__legend-item">
              <span className={`tables-manager__legend-dot tables-manager__legend-dot--${status}`} />
              {STATUS_LABELS[status]} ({statusCounts[status]})
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="tables-manager__summary">
            <span className="tables-manager__summary-value">{tables.length}</span>
            <div className="tables-manager__summary-copy">
              <span className="tables-manager__summary-label">Mesas</span>
              <span className="tables-manager__summary-total">en el local</span>
            </div>
          </div>

          {isAdmin && tables.length > 0 && !isEditingLayout && (
            <button
              type="button"
              className="tables-manager__btn tables-manager__btn--ghost"
              onClick={startEditingLayout}
            >
              <Move size={16} />
              Editar croquis
            </button>
          )}

          {isAdmin && isEditingLayout && (
            <>
              <button
                type="button"
                className="tables-manager__btn tables-manager__btn--ghost"
                onClick={cancelEditingLayout}
                disabled={saveLayoutMutation.isPending}
              >
                <X size={16} />
                Cancelar
              </button>
              <button
                type="button"
                className="tables-manager__btn"
                onClick={handleSaveLayout}
                disabled={saveLayoutMutation.isPending}
              >
                {saveLayoutMutation.isPending ? (
                  <Loader2 className="tables-manager__spin" size={16} />
                ) : (
                  <Check size={16} />
                )}
                Guardar croquis
              </button>
            </>
          )}

          {showAdminTools && !isEditingLayout && (
            <button type="button" className="tables-manager__btn" onClick={openCreateForm}>
              <Plus size={16} />
              Nueva mesa
            </button>
          )}

          {variant === 'dashboard' && isAdmin && !isEditingLayout && (
            <a href="/panel/mesas" className="tables-manager__btn tables-manager__btn--ghost">
              Administrar mesas
            </a>
          )}
        </div>
      </div>

      {displayError && <Alert>{displayError}</Alert>}

      {isEditingLayout && (
        <div className="tables-manager__edit-banner" role="status">
          <Move size={16} />
          <span>
            Arrastra las mesas para ubicarlas como están en el local. Luego toca{' '}
            <strong>Guardar croquis</strong>.
          </span>
          <button
            type="button"
            className="tables-manager__banner-link"
            onClick={arrangeInGrid}
            disabled={saveLayoutMutation.isPending}
          >
            <LayoutGrid size={14} />
            Ordenar en cuadrícula
          </button>
        </div>
      )}

      {isPending ? (
        <SkeletonGrid count={8} />
      ) : tables.length === 0 ? (
        <EmptyState
          title="No hay mesas configuradas."
          actions={
            showAdminTools ? (
              <button type="button" className="tables-manager__btn" onClick={openCreateForm}>
                <Plus size={16} />
                Crear primera mesa
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="tables-floor__scroll" ref={scrollRef}>
          <div
            className="tables-floor__viewport"
            style={floorCrop ? { height: `${floorCrop.height}px` } : undefined}
          >
          <div
            ref={floorRef}
            className={`tables-floor${isEditingLayout ? ' tables-floor--editing' : ''}`}
            style={floorCrop ? { top: `${-floorCrop.offset}px` } : undefined}
          >
            {tables.map((table) => {
              const isActing = actingId === table.id;
              const isDragging = draggingId === table.id;
              const pos = activePositions[table.id] ?? { x: 50, y: 50 };
              const statusText =
                table.status === 'limpieza' ? 'Por limpiar' : STATUS_LABELS[table.status];

              return (
                <div
                  key={table.id}
                  className={`tables-floor__item${isDragging ? ' tables-floor__item--dragging' : ''}`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    title={isEditingLayout ? 'Arrastra para mover' : STATUS_HINTS[table.status]}
                    className={`tables-floor__table tables-floor__table--${table.status}${
                      isEditingLayout ? ' tables-floor__table--editable' : ''
                    }${isActing ? ' tables-floor__table--busy' : ''}`}
                    onClick={() => handleTableClick(table)}
                    onPointerDown={(event) => handleCardPointerDown(table.id, event)}
                    onPointerMove={(event) => handleCardPointerMove(table.id, event)}
                    onPointerUp={() => handleCardPointerUp(table.id)}
                    onPointerCancel={() => handleCardPointerUp(table.id)}
                    onKeyDown={(event) => handleCardKeyDown(table, event)}
                    aria-disabled={isActing}
                    aria-label={
                      isEditingLayout
                        ? `Mover mesa ${table.number}. Usa las flechas del teclado o arrastra`
                        : `Mesa ${table.number}, ${statusText}. ${STATUS_HINTS[table.status]}`
                    }
                  >
                    <span className="tables-floor__number">{table.number}</span>
                    <span className="tables-floor__status">
                      {isActing ? <Loader2 size={11} className="tables-manager__spin" /> : null}
                      {isActing ? 'Procesando' : statusText}
                    </span>
                    <span className="tables-floor__capacity">
                      <Users size={11} />
                      {table.capacity}
                    </span>
                  </div>

                  {showAdminTools && !isEditingLayout && (
                    <div className="tables-floor__actions">
                      <button
                        type="button"
                        className="tables-floor__action"
                        onClick={(event) => openEditForm(table, event)}
                        aria-label={`Editar mesa ${table.number}`}
                        title="Editar mesa"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        className="tables-floor__action tables-floor__action--danger"
                        onClick={(event) => handleDeleteClick(table, event)}
                        aria-label={`Eliminar mesa ${table.number}`}
                        title="Eliminar mesa"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {showAdminTools && formMode && (
        <Modal
          open
          onClose={closeForm}
          title={formMode === 'create' ? 'Nueva mesa' : 'Editar mesa'}
          panelClassName="tables-manager__modal"
          className="tables-manager__modal-backdrop"
        >
          <form className="tables-manager__form" onSubmit={handleSubmit}>
            <div className="tables-manager__field">
              <label htmlFor="table-number">Número</label>
              <input
                id="table-number"
                type="text"
                value={form.number}
                onChange={(event) => setForm((prev) => ({ ...prev, number: event.target.value }))}
                required
                autoFocus
              />
            </div>

            <div className="tables-manager__field">
              <label htmlFor="table-capacity">Capacidad</label>
              <input
                id="table-capacity"
                type="number"
                min={1}
                max={50}
                value={form.capacity}
                onChange={(event) => setForm((prev) => ({ ...prev, capacity: event.target.value }))}
                required
              />
            </div>

            <div className="tables-manager__modal-actions">
              <button type="button" className="tables-manager__btn tables-manager__btn--ghost" onClick={closeForm}>
                Cancelar
              </button>
              <button type="submit" className="tables-manager__btn" disabled={saving}>
                {saving ? <Loader2 className="tables-manager__spin" size={16} /> : null}
                {formMode === 'create' ? 'Crear' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showAdminTools && confirmDeleteId && editingTable && (
        <Modal
          open
          onClose={closeForm}
          title={`Eliminar mesa ${editingTable.number}`}
          panelClassName="tables-manager__modal"
          className="tables-manager__modal-backdrop"
        >
          <p style={{ margin: '0 0 1.25rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Esta acción no se puede deshacer. Solo se puede eliminar si no tiene comandas activas.
          </p>

          <div className="tables-manager__modal-actions">
            <button type="button" className="tables-manager__btn tables-manager__btn--ghost" onClick={closeForm}>
              Cancelar
            </button>
            <button
              type="button"
              className="tables-manager__btn tables-manager__btn--danger"
              disabled={saving}
              onClick={() => deleteMutation.mutate(confirmDeleteId)}
            >
              {saving ? <Loader2 className="tables-manager__spin" size={16} /> : null}
              Eliminar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default withAppProviders(TablesManager);
