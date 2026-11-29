import { NextRequest, NextResponse } from 'next/server';
import { getSessionId } from '@/lib/session';
import { getConnection } from '@/lib/store';
import { publishText, MetaError } from '@/lib/meta';
export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  try {
    const sessionId = await getSessionId(); if (!sessionId) return NextResponse.json({ error: 'Facebook is not connected. Connect a Page first.' }, { status: 401 });
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    const { pageId, message } = body as { pageId?: unknown; message?: unknown };
    if (typeof pageId !== 'string' || !/^\d{5,30}$/.test(pageId)) return NextResponse.json({ error: 'Select a valid Facebook Page.' }, { status: 400 });
    if (typeof message !== 'string' || !message.trim() || message.length > 5000) return NextResponse.json({ error: 'Post text must contain 1–5000 characters.' }, { status: 400 });
    const connection = await getConnection(sessionId); const page = connection?.pages.find(p => p.id === pageId);
    if (!page) return NextResponse.json({ error: 'That Page is not part of this connected session. Reconnect Facebook.' }, { status: 403 });
    if (!page.accessToken) return NextResponse.json({ error: 'No Page access token is available. Reconnect and grant the required permissions.' }, { status: 403 });
    if (!page.tasks.some(task => ['CREATE_CONTENT', 'MANAGE'].includes(task))) return NextResponse.json({ error: 'Your Facebook account does not have the Page task required to publish content.' }, { status: 403 });
    const result = await publishText(page.id, message.trim(), page.accessToken);
    if (!result.id) return NextResponse.json({ error: 'Meta did not return a post ID. No success is being reported.' }, { status: 502 });
    return NextResponse.json({ success: true, postId: result.id });
  } catch (error) {
    if (error instanceof MetaError) {
      const status = error.code === 190 ? 401 : error.code === 200 ? 403 : 502;
      return NextResponse.json({ error: error.message, metaCode: error.code }, { status });
    }
    const message = error instanceof Error ? error.message : 'Publishing failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
