import { describe, expect, it } from 'vitest';

import type { ExchangeRates } from '@/lib/db/types';
import {
  copFromForeignAmount,
  isForeignAmountWithinRate,
  payableForeignAmount,
  settlePaymentLines,
} from '@/lib/payments/settlement';
import { roundToCents } from '@/lib/utils/currency';

const rates: ExchangeRates = {
  id: 'default',
  usd_rate: 4000,
  bs_rate: 35.55,
  updated_at: '2026-01-01T00:00:00.000Z',
  updated_by: null,
};

describe('USD base settlement', () => {
  it('redondea un equivalente en Bs al céntimo cobrable multiplicando por la tasa', () => {
    const totalUsd = 10.33;
    const exactBs = totalUsd * rates.bs_rate;

    expect(exactBs).toBeCloseTo(367.2315, 4);
    expect(payableForeignAmount(totalUsd, 'bs', rates)).toBe(367.23);
    expect(roundToCents(6.5252622772)).toBe(6.53);
  });

  it('cierra la cuenta en Bs con el céntimo más cercano aunque la tasa no sea exacta', () => {
    const totalUsd = 10.33;
    const settled = settlePaymentLines(
      [{ method: 'pago_movil', amount: 367.23 }],
      totalUsd,
      rates,
    );

    expect(settled.remainingCop).toBe(0);
    expect(settled.paidCop).toBe(totalUsd);
    expect(settled.payments).toEqual([
      {
        payment_method: 'pago_movil',
        amount_cop: totalUsd,
        foreign_currency: 'bs',
        foreign_amount: 367.23,
      },
    ]);
    expect(settled.tenders[0].snappedToRemaining).toBe(false);
    expect(isForeignAmountWithinRate(367.23, totalUsd, 'bs', rates)).toBe(true);
  });

  it('no cierra la cuenta si falta más de la tolerancia de redondeo', () => {
    const totalUsd = 10.33;
    const settled = settlePaymentLines(
      [{ method: 'pago_movil', amount: 365 }],
      totalUsd,
      rates,
    );

    expect(settled.remainingCop).toBeGreaterThan(0.01);
    expect(isForeignAmountWithinRate(365, totalUsd, 'bs', rates)).toBe(false);
  });

  it('permite combinar dólares y bolívares sin dejar residuo', () => {
    const totalUsd = 10;
    const settled = settlePaymentLines(
      [
        { method: 'usd_efectivo', amount: 4 },
        { method: 'pago_movil', amount: 6 * rates.bs_rate },
      ],
      totalUsd,
      rates,
    );

    expect(settled.remainingCop).toBe(0);
    expect(settled.payments[0].amount_cop).toBe(4);
    expect(settled.payments[1].amount_cop).toBe(6);
  });

  it('ajusta el segundo pago en Bs al restante multiplicando por la tasa', () => {
    const totalUsd = 10.33;
    const remainingAfterFourDollars = roundToCents(
      totalUsd - copFromForeignAmount(4, 'usd', rates),
    );
    const payableBs = payableForeignAmount(remainingAfterFourDollars, 'bs', rates);
    const settled = settlePaymentLines(
      [
        { method: 'usd_efectivo', amount: 4 },
        { method: 'pago_movil', amount: payableBs },
      ],
      totalUsd,
      rates,
    );

    expect(payableBs).toBe(225.03);
    expect(settled.remainingCop).toBe(0);
    expect(settled.paidCop).toBe(totalUsd);
  });
});
