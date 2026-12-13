import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { setupTestDatabase, teardownTestDatabase } from '@/test/db';

describe('tables croquis positions', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    const { resetDbClient } = await import('@/lib/db/client');
    resetDbClient();
    teardownTestDatabase();
  });

  it('crea mesas con pos_x/pos_y en null y guarda posiciones en lote', async () => {
    const { createTable, listTables, updateTablePositions } = await import('@/lib/db/tables');

    const t1 = await createTable({ number: '1', capacity: 4 });
    const t2 = await createTable({ number: '2', capacity: 2 });

    expect(t1.pos_x).toBeNull();
    expect(t1.pos_y).toBeNull();

    const updated = await updateTablePositions([
      { id: t1.id, pos_x: 22.5, pos_y: 35 },
      { id: t2.id, pos_x: 78, pos_y: 64.5 },
    ]);

    const byId = new Map(updated.map((t) => [t.id, t]));
    expect(byId.get(t1.id)?.pos_x).toBe(22.5);
    expect(byId.get(t1.id)?.pos_y).toBe(35);
    expect(byId.get(t2.id)?.pos_x).toBe(78);
    expect(byId.get(t2.id)?.pos_y).toBe(64.5);

    const listed = await listTables();
    expect(listed).toHaveLength(2);
    expect(listed.find((t) => t.id === t1.id)?.pos_x).toBe(22.5);
  });
});
