import type { APIRoute } from 'astro';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getTipsReport } from '@/lib/db/tips';

export const GET: APIRoute = async (context) => {
  const auth = requireAdmin(context);
  if (auth instanceof Response) return auth;

  const from = context.url.searchParams.get('from')?.trim() || undefined;
  const to = context.url.searchParams.get('to')?.trim() || undefined;

  try {
    const report = await getTipsReport({ from, to });
    return Response.json(report);
  } catch (error) {
    console.error('Error al generar reporte de propinas:', error);
    return Response.json({ error: 'No se pudo cargar el reporte de propinas' }, { status: 500 });
  }
};
