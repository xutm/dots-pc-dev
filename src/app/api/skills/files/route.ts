import { getSnapshotFiles } from '@/lib/agent/snapshot';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const conversationId = req.nextUrl.searchParams.get('conversationId');

  if (!conversationId) {
    return Response.json({ files: {} });
  }

  // Read from database snapshot (persisted when AI finishes)
  const files = await getSnapshotFiles(conversationId);
  return Response.json({ files });
}
