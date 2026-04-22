import { getSandbox } from '@/lib/agent/sandbox';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const conversationId = req.nextUrl.searchParams.get('conversationId');
  const path = req.nextUrl.searchParams.get('path') || 'skill.tar.gz';

  if (!conversationId) {
    return new Response('Missing conversationId', { status: 400 });
  }

  try {
    const sandbox = await getSandbox(conversationId);
    const buf = await sandbox.readFileToBuffer({ path });

    if (!buf) {
      return new Response('File not found', { status: 404 });
    }

    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/gzip',
        'Content-Disposition': `attachment; filename="${path}"`,
      },
    });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
}
