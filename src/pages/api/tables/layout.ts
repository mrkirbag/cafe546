import type { APIRoute } from 'astro';

import { requireAdmin } from '@/lib/auth/require-admin';
import { updateTablePositions, type TablePositionUpdate } from '@/lib/db/tables';

function isValidCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

export const PATCH: APIRoute = async (context) => {
  const auth = requireAdmin(context);
  if (auth instanceof Response) return auth;

  let body: { positions?: unknown };

  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: 'Datos inválidos' }, { status: 400 });
  }

  if (!Array.isArray(body.positions) || body.positions.length === 0) {
    return Response.json({ error: 'Se requiere la lista de posiciones' }, { status: 400 });
  }

  const sanitized: TablePositionUpdate[] = [];

  for (const item of body.positions) {
    if (!item || typeof item !== 'object') {
      return Response.json({ error: 'Posición inválida' }, { status: 400 });
    }

    const record = item as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    const pos_x = record.pos_x;
    const pos_y = record.pos_y;

    if (!id || !isValidCoordinate(pos_x) || !isValidCoordinate(pos_y)) {
      return Response.json(
        { error: 'Cada mesa debe tener id y coordenadas válidas (0–100)' },
        { status: 400 },
      );
    }

    sanitized.push({
      id,
      pos_x: Math.round(pos_x * 100) / 100,
      pos_y: Math.round(pos_y * 100) / 100,
    });
  }

  const tables = await updateTablePositions(sanitized);
  return Response.json({ tables });
};
