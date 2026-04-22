import { db } from '@/lib/db';
import { skills } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// PUT: batch update sort order
export async function PUT(req: Request) {
  const { orders } = await req.json() as { orders: { id: string; sortOrder: number }[] };
  if (!Array.isArray(orders)) {
    return Response.json({ error: 'Missing orders array' }, { status: 400 });
  }
  await Promise.all(
    orders.map((o) => db.update(skills).set({ sortOrder: o.sortOrder }).where(eq(skills.id, o.id)))
  );
  return Response.json({ ok: true });
}
