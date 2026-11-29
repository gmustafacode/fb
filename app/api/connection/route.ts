import { NextResponse } from 'next/server';
import { getSessionId } from '@/lib/session';
import { getConnection } from '@/lib/store';
export const runtime = 'nodejs';
export async function GET() {
  try {
    const id = await getSessionId(); if (!id) return NextResponse.json({ connected: false });
    const connection = await getConnection(id); if (!connection) return NextResponse.json({ connected: false });
    return NextResponse.json({ connected: true, pages: connection.pages.map(({ id, name, tasks }) => ({ id, name, tasks })), connectedAt: connection.connectedAt });
  } catch (error) { const message = error instanceof Error ? error.message : 'Unable to read connection.'; return NextResponse.json({ error: message }, { status: 500 }); }
}
