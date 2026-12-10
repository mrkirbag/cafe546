import { brand } from '@/data/brand';
import { createId } from '@/lib/utils/id';
import { convertBsToCop, convertUsdToCop, roundToCents } from '@/lib/utils/currency';

import { db } from './client';
import type { SqlArgs } from './sql';
import type { ExchangeRates, OrderTip, OrderTipInput, OrderType, TipCurrency, UserRole } from './types';

export type TipsReportFilters = {
  from?: string;
  to?: string;
};

export type TipsReportSummary = {
  total_usd: number;
  total_cop: number;
  total_bs: number;
  total_base: number;
  tips_count: number;
  orders_count: number;
};

export type TipReportDetail = {
  id: string;
  order_id: string;
  order_type: OrderType;
  table_number: string | null;
  customer_name: string | null;
  currency: TipCurrency;
  amount: number;
  amount_base: number;
  created_at: string;
  user_id: string;
  username: string;
};

export type TipEmployee = {
  id: string;
  username: string;
  role: UserRole;
};

export type TipsReport = {
  summary: TipsReportSummary;
  details: TipReportDetail[];
  employees: TipEmployee[];
};

export function isValidTipCurrency(value: string): value is TipCurrency {
  return value === 'usd' || value === 'cop' || value === 'bs';
}

export function tipAmountToBase(
  amount: number,
  currency: TipCurrency,
  rates: Pick<ExchangeRates, 'usd_rate' | 'bs_rate'> | null,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const isUsdPrimary = (brand.currency.code as string) === 'USD';

  if (isUsdPrimary) {
    if (currency === 'usd') return roundToCents(amount);
    if (!rates) return 0;
    if (currency === 'cop') {
      return rates.usd_rate > 0 ? roundToCents(amount / rates.usd_rate) : 0;
    }
    return rates.bs_rate > 0 ? roundToCents(amount / rates.bs_rate) : 0;
  }

  if (currency === 'cop') return Math.round(amount);
  if (!rates) return 0;
  if (currency === 'usd') return convertUsdToCop(amount, rates);
  return convertBsToCop(amount, rates);
}

export async function createOrderTips(
  orderId: string,
  cashRegisterId: string | null,
  userId: string,
  tips: OrderTipInput[],
  rates: Pick<ExchangeRates, 'usd_rate' | 'bs_rate'> | null,
): Promise<OrderTip[]> {
  const validTips = tips.filter((t) => Number.isFinite(t.amount) && t.amount > 0);
  if (validTips.length === 0) return [];

  const now = new Date().toISOString();
  const created: OrderTip[] = [];

  for (const tip of validTips) {
    const id = createId();
    const amount = tip.currency === 'cop' ? Math.round(tip.amount) : roundToCents(tip.amount);
    const amountBase = tipAmountToBase(amount, tip.currency, rates);

    await db.execute({
      sql: `
        INSERT INTO order_tips (
          id, order_id, cash_register_id, user_id, currency, amount, amount_base, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [id, orderId, cashRegisterId, userId, tip.currency, amount, amountBase, now],
    });

    created.push({
      id,
      order_id: orderId,
      cash_register_id: cashRegisterId,
      user_id: userId,
      currency: tip.currency,
      amount,
      amount_base: amountBase,
      created_at: now,
    });
  }

  return created;
}

export async function getOrderTips(orderId: string): Promise<OrderTip[]> {
  const result = await db.execute({
    sql: `
      SELECT id, order_id, cash_register_id, user_id, currency, amount, amount_base, created_at
      FROM order_tips
      WHERE order_id = ?
      ORDER BY created_at ASC
    `,
    args: [orderId],
  });

  return result.rows.map((row) => ({
    id: String(row.id),
    order_id: String(row.order_id),
    cash_register_id: row.cash_register_id ? String(row.cash_register_id) : null,
    user_id: String(row.user_id),
    currency: String(row.currency) as TipCurrency,
    amount: Number(row.amount),
    amount_base: Number(row.amount_base),
    created_at: String(row.created_at),
  }));
}

export async function getTipsReport(filters: TipsReportFilters = {}): Promise<TipsReport> {
  const conditions: string[] = ['1 = 1'];
  const args: SqlArgs = [];

  if (filters.from) {
    conditions.push('t.created_at >= ?');
    args.push(filters.from);
  }

  if (filters.to) {
    conditions.push('t.created_at <= ?');
    args.push(filters.to);
  }

  const whereClause = conditions.join(' AND ');

  const [summaryResult, detailsResult, employeesResult] = await Promise.all([
    db.execute({
      sql: `
        SELECT
          COALESCE(SUM(CASE WHEN t.currency = 'usd' THEN t.amount ELSE 0 END), 0) AS total_usd,
          COALESCE(SUM(CASE WHEN t.currency = 'cop' THEN t.amount ELSE 0 END), 0) AS total_cop,
          COALESCE(SUM(CASE WHEN t.currency = 'bs' THEN t.amount ELSE 0 END), 0) AS total_bs,
          COALESCE(SUM(t.amount_base), 0) AS total_base,
          COUNT(*) AS tips_count,
          COUNT(DISTINCT t.order_id) AS orders_count
        FROM order_tips t
        WHERE ${whereClause}
      `,
      args,
    }),
    db.execute({
      sql: `
        SELECT
          t.id,
          t.order_id,
          o.order_type,
          tbl.number AS table_number,
          o.customer_name,
          t.currency,
          t.amount,
          t.amount_base,
          t.created_at,
          t.user_id,
          u.username
        FROM order_tips t
        INNER JOIN orders o ON o.id = t.order_id
        LEFT JOIN tables tbl ON tbl.id = o.table_id
        INNER JOIN users u ON u.id = t.user_id
        WHERE ${whereClause}
        ORDER BY t.created_at DESC
      `,
      args,
    }),
    db.execute({
      sql: `
        SELECT id, username, role
        FROM users
        WHERE active = 1
        ORDER BY username ASC
      `,
      args: [],
    }),
  ]);

  const summaryRow = (summaryResult.rows[0] ?? {}) as Record<string, unknown>;

  return {
    summary: {
      total_usd: Number(summaryRow.total_usd ?? 0),
      total_cop: Number(summaryRow.total_cop ?? 0),
      total_bs: Number(summaryRow.total_bs ?? 0),
      total_base: Number(summaryRow.total_base ?? 0),
      tips_count: Number(summaryRow.tips_count ?? 0),
      orders_count: Number(summaryRow.orders_count ?? 0),
    },
    details: detailsResult.rows.map((row) => ({
      id: String(row.id),
      order_id: String(row.order_id),
      order_type: String(row.order_type) as OrderType,
      table_number: row.table_number ? String(row.table_number) : null,
      customer_name: row.customer_name ? String(row.customer_name) : null,
      currency: String(row.currency) as TipCurrency,
      amount: Number(row.amount),
      amount_base: Number(row.amount_base),
      created_at: String(row.created_at),
      user_id: String(row.user_id),
      username: String(row.username),
    })),
    employees: employeesResult.rows.map((row) => ({
      id: String(row.id),
      username: String(row.username),
      role: String(row.role) as UserRole,
    })),
  };
}
