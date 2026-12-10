import { useQuery } from '@tanstack/react-query';
import { CalendarClock, HandCoins, Plus, Trash2, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Alert, EmptyState, Spinner } from '@/components/ui/Feedback';
import { fetchJson } from '@/lib/api/parseError';
import type { TipsReport } from '@/lib/db/tips';
import { withAppProviders } from '@/lib/providers/withAppProviders';
import { formatBs, formatCop, formatCopCurrency, formatUsd } from '@/lib/utils/currency';
import { formatDateTime } from '@/lib/utils/datetime';

import './TipsDashboard.css';

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getTodayRange(): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  return { from: toLocalDateTimeInput(start), to: toLocalDateTimeInput(end) };
}

function formatTipOrigin(detail: TipsReport['details'][number]): string {
  if (detail.order_type === 'mesa') {
    return detail.table_number ? `Mesa ${detail.table_number}` : 'Mesa';
  }
  if (detail.order_type === 'delivery') {
    return detail.customer_name ? `Domicilio · ${detail.customer_name}` : 'Domicilio';
  }
  return detail.customer_name ? `Para llevar · ${detail.customer_name}` : 'Para llevar';
}

function formatTipCurrencyAmount(amount: number, currency: 'usd' | 'cop' | 'bs'): string {
  if (currency === 'usd') return formatUsd(amount);
  if (currency === 'cop') return formatCopCurrency(amount);
  return formatBs(amount);
}

type SplitMode = 'percent' | 'amount';

type CustomParticipant = {
  id: string;
  username: string;
  role: string;
};

type ManualShare = {
  percent: string;
  usd: string;
  cop: string;
  bs: string;
};

function TipsDashboard() {
  const initial = useMemo(() => getTodayRange(), []);
  const [fromInput, setFromInput] = useState(initial.from);
  const [toInput, setToInput] = useState(initial.to);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [customParticipants, setCustomParticipants] = useState<CustomParticipant[]>([]);
  const [customName, setCustomName] = useState('');
  const [splitMode, setSplitMode] = useState<SplitMode>('percent');
  const [shares, setShares] = useState<Record<string, ManualShare>>({});
  const [initializedEmployees, setInitializedEmployees] = useState(false);

  const fromIso = useMemo(() => (fromInput ? new Date(fromInput).toISOString() : ''), [fromInput]);
  const toIso = useMemo(() => {
    if (!toInput) return '';
    const d = new Date(toInput);
    d.setSeconds(59, 999);
    return d.toISOString();
  }, [toInput]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['tips-report', fromIso, toIso],
    queryFn: () => {
      const params = new URLSearchParams();
      if (fromIso) params.set('from', fromIso);
      if (toIso) params.set('to', toIso);
      return fetchJson<TipsReport>(`/api/tips?${params.toString()}`);
    },
  });

  useEffect(() => {
    if (!initializedEmployees && data?.employees && data.employees.length > 0) {
      setSelectedEmployeeIds(data.employees.map((e) => e.id));
      setInitializedEmployees(true);
    }
  }, [data?.employees, initializedEmployees]);

  function applyPreset(preset: 'today' | 'last12h' | 'week' | 'month') {
    const now = new Date();
    if (preset === 'today') {
      const range = getTodayRange();
      setFromInput(range.from);
      setToInput(range.to);
      return;
    }
    if (preset === 'last12h') {
      const start = new Date(now.getTime() - 12 * 60 * 60 * 1000);
      setFromInput(toLocalDateTimeInput(start));
      setToInput(toLocalDateTimeInput(now));
      return;
    }
    if (preset === 'week') {
      const day = now.getDay();
      const diff = day === 0 ? 6 : day - 1;
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff, 0, 0, 0);
      setFromInput(toLocalDateTimeInput(start));
      setToInput(toLocalDateTimeInput(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)));
      return;
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    setFromInput(toLocalDateTimeInput(start));
    setToInput(toLocalDateTimeInput(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)));
  }

  function toggleEmployee(id: string) {
    setSelectedEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function addCustomParticipant() {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const id = `custom-${Date.now()}`;
    setCustomParticipants((prev) => [...prev, { id, username: trimmed, role: 'personal' }]);
    setSelectedEmployeeIds((prev) => [...prev, id]);
    setCustomName('');
  }

  function removeCustomParticipant(id: string) {
    setCustomParticipants((prev) => prev.filter((p) => p.id !== id));
    setSelectedEmployeeIds((prev) => prev.filter((item) => item !== id));
  }

  function updateShare(id: string, patch: Partial<ManualShare>) {
    setShares((prev) => ({
      ...prev,
      [id]: {
        percent: prev[id]?.percent ?? '',
        usd: prev[id]?.usd ?? '',
        cop: prev[id]?.cop ?? '',
        bs: prev[id]?.bs ?? '',
        ...patch,
      },
    }));
  }

  function distributeEqually() {
    if (selectedParticipants.length === 0) return;
    const equalPct = (100 / selectedParticipants.length).toFixed(2).replace(/\.00$/, '');
    setShares((prev) => {
      const next = { ...prev };
      selectedParticipants.forEach((p) => {
        next[p.id] = {
          percent: equalPct,
          usd: summary ? (summary.total_usd / selectedParticipants.length).toFixed(2) : '0',
          cop: summary ? String(Math.round(summary.total_cop / selectedParticipants.length)) : '0',
          bs: summary ? (summary.total_bs / selectedParticipants.length).toFixed(2) : '0',
        };
      });
      return next;
    });
  }

  const summary = data?.summary;
  const employees = data?.employees ?? [];
  const allParticipants = [...employees, ...customParticipants];
  const selectedParticipants = allParticipants.filter((e) => selectedEmployeeIds.includes(e.id));

  const totalAssignedPercent = selectedParticipants.reduce((acc, p) => {
    const val = Number(shares[p.id]?.percent ?? 0);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  const totalAssignedUsd = selectedParticipants.reduce((acc, p) => {
    const val = Number(shares[p.id]?.usd ?? 0);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);
  const totalAssignedCop = selectedParticipants.reduce((acc, p) => {
    const val = Number(shares[p.id]?.cop ?? 0);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);
  const totalAssignedBs = selectedParticipants.reduce((acc, p) => {
    const val = Number(shares[p.id]?.bs ?? 0);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  return (
    <div className="tips-dashboard">
      <section className="tips-dashboard__filters">
        <div className="tips-dashboard__presets">
          <button type="button" className="tips-dashboard__preset-btn" onClick={() => applyPreset('today')}>
            Hoy
          </button>
          <button type="button" className="tips-dashboard__preset-btn" onClick={() => applyPreset('last12h')}>
            Últimas 12 h
          </button>
          <button type="button" className="tips-dashboard__preset-btn" onClick={() => applyPreset('week')}>
            Esta semana
          </button>
          <button type="button" className="tips-dashboard__preset-btn" onClick={() => applyPreset('month')}>
            Este mes
          </button>
        </div>

        <div className="tips-dashboard__date-row">
          <label className="tips-dashboard__date-field">
            <span>Desde (fecha y hora)</span>
            <input
              type="datetime-local"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
            />
          </label>
          <label className="tips-dashboard__date-field">
            <span>Hasta (fecha y hora)</span>
            <input
              type="datetime-local"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
            />
          </label>
        </div>
      </section>

      {error && (
        <Alert>{error instanceof Error ? error.message : 'No se pudieron cargar las propinas'}</Alert>
      )}

      {isLoading ? (
        <Spinner label="Cargando propinas…" />
      ) : summary ? (
        <>
          <section className="tips-dashboard__kpis">
            <article className="tips-dashboard__kpi">
              <span className="tips-dashboard__kpi-label">Propinas en USD</span>
              <strong className="tips-dashboard__kpi-value">{formatUsd(summary.total_usd)}</strong>
            </article>
            <article className="tips-dashboard__kpi">
              <span className="tips-dashboard__kpi-label">Propinas en COP</span>
              <strong className="tips-dashboard__kpi-value">{formatCopCurrency(summary.total_cop)}</strong>
            </article>
            <article className="tips-dashboard__kpi">
              <span className="tips-dashboard__kpi-label">Propinas en BS</span>
              <strong className="tips-dashboard__kpi-value">{formatBs(summary.total_bs)}</strong>
            </article>
            <article className="tips-dashboard__kpi tips-dashboard__kpi--highlight">
              <span className="tips-dashboard__kpi-label">Equivalente total</span>
              <strong className="tips-dashboard__kpi-value">{formatCop(summary.total_base)}</strong>
              <span className="tips-dashboard__kpi-sub">
                {summary.tips_count} {summary.tips_count === 1 ? 'registro' : 'registros'} en{' '}
                {summary.orders_count} {summary.orders_count === 1 ? 'comanda' : 'comandas'}
              </span>
            </article>
          </section>

          <section className="tips-dashboard__split-card">
            <header className="tips-dashboard__split-header">
              <div className="tips-dashboard__split-title-group">
                <Users size={18} />
                <div>
                  <h2>Subdividir manualmente entre empleados</h2>
                  <p>Asigna manualmente el porcentaje (%) o el monto por moneda para cada persona.</p>
                </div>
              </div>
              <div className="tips-dashboard__split-actions">
                <div className="tips-dashboard__mode-switch" role="group" aria-label="Modo de reparto">
                  <button
                    type="button"
                    className={`tips-dashboard__mode-btn${splitMode === 'percent' ? ' tips-dashboard__mode-btn--active' : ''}`}
                    onClick={() => setSplitMode('percent')}
                  >
                    Por %
                  </button>
                  <button
                    type="button"
                    className={`tips-dashboard__mode-btn${splitMode === 'amount' ? ' tips-dashboard__mode-btn--active' : ''}`}
                    onClick={() => setSplitMode('amount')}
                  >
                    Por montos
                  </button>
                </div>
                <button
                  type="button"
                  className="tips-dashboard__link-btn"
                  onClick={distributeEqually}
                  disabled={selectedParticipants.length === 0}
                >
                  Igualar
                </button>
                <button
                  type="button"
                  className="tips-dashboard__link-btn"
                  onClick={() => setSelectedEmployeeIds(allParticipants.map((e) => e.id))}
                >
                  Todos
                </button>
                <button
                  type="button"
                  className="tips-dashboard__link-btn"
                  onClick={() => setSelectedEmployeeIds([])}
                >
                  Limpiar
                </button>
              </div>
            </header>

            <div className="tips-dashboard__employees">
              {allParticipants.map((emp) => {
                const selected = selectedEmployeeIds.includes(emp.id);
                const isCustom = emp.id.startsWith('custom-');
                return (
                  <div key={emp.id} className="tips-dashboard__emp-item">
                    <button
                      type="button"
                      className={`tips-dashboard__emp-chip${selected ? ' tips-dashboard__emp-chip--active' : ''}`}
                      onClick={() => toggleEmployee(emp.id)}
                    >
                      <span>{emp.username}</span>
                      <small>{emp.role}</small>
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        className="tips-dashboard__emp-remove"
                        onClick={() => removeCustomParticipant(emp.id)}
                        aria-label={`Quitar a ${emp.username}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="tips-dashboard__add-person">
              <input
                type="text"
                placeholder="Agregar otra persona (ej. Carlos - cocina)…"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomParticipant();
                  }
                }}
              />
              <button type="button" onClick={addCustomParticipant} disabled={!customName.trim()}>
                <Plus size={15} />
                Agregar
              </button>
            </div>

            {selectedParticipants.length > 0 ? (
              <div className="tips-dashboard__split-result">
                <div className="tips-dashboard__split-summary">
                  {splitMode === 'percent' ? (
                    <>
                      <span>
                        Porcentaje asignado:{' '}
                        <strong
                          className={
                            Math.abs(totalAssignedPercent - 100) < 0.05
                              ? 'tips-dashboard__status-ok'
                              : 'tips-dashboard__status-warn'
                          }
                        >
                          {totalAssignedPercent.toFixed(1).replace(/\.0$/, '')}%
                        </strong>{' '}
                        de 100%
                      </span>
                      <span className="tips-dashboard__status-muted">
                        Restante: {(100 - totalAssignedPercent).toFixed(1).replace(/\.0$/, '')}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Restante por repartir:</span>
                      <div className="tips-dashboard__split-amounts">
                        <span>
                          USD: <strong>{formatUsd(summary.total_usd - totalAssignedUsd)}</strong>
                        </span>
                        <span>
                          COP: <strong>{formatCopCurrency(summary.total_cop - totalAssignedCop)}</strong>
                        </span>
                        <span>
                          BS: <strong>{formatBs(summary.total_bs - totalAssignedBs)}</strong>
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <ul className="tips-dashboard__split-list">
                  {selectedParticipants.map((emp) => {
                    const share = shares[emp.id] ?? { percent: '', usd: '', cop: '', bs: '' };
                    const pct = Math.max(0, Number(share.percent) || 0);
                    const pctUsd = (summary.total_usd * pct) / 100;
                    const pctCop = (summary.total_cop * pct) / 100;
                    const pctBs = (summary.total_bs * pct) / 100;

                    return (
                      <li key={emp.id} className="tips-dashboard__split-row">
                        <span className="tips-dashboard__split-name">
                          {emp.username} <small>({emp.role})</small>
                        </span>

                        {splitMode === 'percent' ? (
                          <div className="tips-dashboard__manual-inputs">
                            <label className="tips-dashboard__inline-input">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                placeholder="0"
                                value={share.percent}
                                onChange={(e) => updateShare(emp.id, { percent: e.target.value })}
                              />
                              <span>%</span>
                            </label>
                            <span className="tips-dashboard__split-values">
                              {formatUsd(pctUsd)} · {formatCopCurrency(pctCop)} · {formatBs(pctBs)}
                            </span>
                          </div>
                        ) : (
                          <div className="tips-dashboard__manual-inputs">
                            <label className="tips-dashboard__inline-input">
                              <span>USD</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={share.usd}
                                onChange={(e) => updateShare(emp.id, { usd: e.target.value })}
                              />
                            </label>
                            <label className="tips-dashboard__inline-input">
                              <span>COP</span>
                              <input
                                type="number"
                                min="0"
                                step="100"
                                placeholder="0"
                                value={share.cop}
                                onChange={(e) => updateShare(emp.id, { cop: e.target.value })}
                              />
                            </label>
                            <label className="tips-dashboard__inline-input">
                              <span>BS</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={share.bs}
                                onChange={(e) => updateShare(emp.id, { bs: e.target.value })}
                              />
                            </label>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="tips-dashboard__split-empty">
                Selecciona o agrega al menos 1 empleado para asignarle su parte manualmente.
              </p>
            )}
          </section>

          <section className="tips-dashboard__details-card">
            <header className="tips-dashboard__details-header">
              <div className="tips-dashboard__split-title-group">
                <CalendarClock size={18} />
                <h2>Detalle de propinas en el rango</h2>
              </div>
            </header>

            {data.details.length === 0 ? (
              <EmptyState
                icon={<HandCoins size={30} />}
                title="No hay propinas registradas en este rango de fecha y hora."
              />
            ) : (
              <div className="tips-dashboard__table-wrap">
                <table className="tips-dashboard__table">
                  <thead>
                    <tr>
                      <th>Fecha y hora</th>
                      <th>Comanda</th>
                      <th>Origen</th>
                      <th>Moneda</th>
                      <th>Monto</th>
                      <th>Equivalente</th>
                      <th>Registró</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.details.map((detail) => (
                      <tr key={detail.id}>
                        <td>{formatDateTime(detail.created_at)}</td>
                        <td>
                          <a href={`/panel/comandas/${detail.order_id}`} className="tips-dashboard__order-link">
                            #{detail.order_id.slice(0, 8)}
                          </a>
                        </td>
                        <td>{formatTipOrigin(detail)}</td>
                        <td>
                          <span className="tips-dashboard__currency-badge">
                            {detail.currency.toUpperCase()}
                          </span>
                        </td>
                        <td className="tips-dashboard__amount">
                          {formatTipCurrencyAmount(detail.amount, detail.currency)}
                        </td>
                        <td>{formatCop(detail.amount_base)}</td>
                        <td>{detail.username}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

export default withAppProviders(TipsDashboard);
