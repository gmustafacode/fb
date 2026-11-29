'use client';
import { useEffect, useState } from 'react';
type Page = { id: string; name: string; tasks: string[] };
type Connection = { connected: boolean; pages?: Page[]; error?: string };
export default function Home() {
  const [connection, setConnection] = useState<Connection>({ connected: false });
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('Hello Facebook! This post was published through my custom Facebook integration application.');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string; postId?: string } | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('error')) setNotice({ kind: 'error', text: params.get('error')! });
    if (params.get('connected')) setNotice({ kind: 'success', text: 'Facebook authorization completed. Your eligible Pages are connected.' });
    fetch('/api/connection', { cache: 'no-store' }).then(r => r.json()).then((data: Connection) => { setConnection(data); if (data.pages?.length) setSelected(data.pages[0].id); }).catch(() => setNotice({ kind: 'error', text: 'Could not load connection status. Refresh the page.' }));
  }, []);
  async function publish() {
    setBusy(true); setNotice(null);
    try {
      const response = await fetch('/api/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pageId: selected, message }) });
      const data = await response.json();
      if (!response.ok || !data.success || !data.postId) throw new Error(data.error || 'Facebook did not confirm the post.');
      setNotice({ kind: 'success', text: 'Facebook confirmed that the post was created.', postId: data.postId });
    } catch (error) { setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Publishing failed. Check your connection and try again.' }); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen px-5 py-14 sm:py-20">
    <section className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-bold text-white">f</div><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-600">Integration test</p><h1 className="text-2xl font-bold tracking-tight">Facebook Publisher</h1></div></div>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="mb-7 text-sm leading-6 text-slate-600">Connect a Facebook account, choose a Page you manage, and publish a real text post through Meta Graph API.</p>
        {!connection.connected ? <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><h2 className="mb-2 font-semibold">Connect your Facebook Page</h2><p className="mb-5 text-sm text-slate-600">You will be redirected to Facebook to review and approve the requested permissions.</p><a href="/api/auth/facebook/start" className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700">Connect Facebook</a></div> : <>
          <div className="mb-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><span className="h-2 w-2 rounded-full bg-emerald-500"/> Facebook connected</div><p className="mt-1 text-xs text-emerald-700">Page access tokens are stored encrypted on the server.</p></div>
          <label htmlFor="page" className="mb-2 block text-sm font-semibold">Facebook Page</label><select id="page" value={selected} onChange={e => setSelected(e.target.value)} className="mb-6 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{connection.pages?.map(page => <option key={page.id} value={page.id}>{page.name}</option>)}</select>
          <label htmlFor="message" className="mb-2 block text-sm font-semibold">Post text</label><textarea id="message" rows={5} maxLength={5000} value={message} onChange={e => setMessage(e.target.value)} className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/><div className="mb-5 mt-1 text-right text-xs text-slate-400">{message.length}/5000</div>
          <button disabled={busy || !selected || !message.trim()} onClick={publish} className="w-full rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">{busy ? 'Publishing…' : 'Publish Test Post'}</button>
        </>}
        {notice && <div role="status" className={`mt-6 rounded-xl border p-4 text-sm ${notice.kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}><p className="font-semibold">{notice.kind === 'success' ? 'Success' : 'Action required'}</p><p className="mt-1 break-words">{notice.text}</p>{notice.postId && <p className="mt-2 break-all font-mono text-xs">Facebook Post ID: {notice.postId}</p>}</div>}
      </div>
      <p className="mt-5 text-center text-xs leading-5 text-slate-500">Minimal demo · Uses Meta's official OAuth and Graph API · No tokens are sent to browser JavaScript</p>
    </section>
  </main>;
}
