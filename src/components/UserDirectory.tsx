import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminApi, AdminApiError, type AdminDirectoryPage } from '../services/adminApi';
type Request = { mode: 'page'; cursor?: string } | { mode: 'search'; kind: 'uid' | 'email'; value: string };
type DirectoryClient = Pick<typeof adminApi,'listUsers'|'searchUsers'>;
const formatDate = (v: string | null) => {
  if (!v) return 'Not recorded';
  const d = new Date(v);
  return Number.isFinite(d.valueOf()) ? new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'}).format(d) : 'Not recorded';
};

export function UserDirectory({onAuthorizationFailure, client=adminApi}:{
  onAuthorizationFailure:(status:401|403)=>void;
  client?:DirectoryClient;
}) {
  const [term,setTerm] = useState('');
  const [kind,setKind] = useState<'email'|'uid'>('email');
  const [page,setPage] = useState<AdminDirectoryPage|null>(null);
  const [current,setCurrent] = useState<Request>({mode:'page'});
  const [previous,setPrevious] = useState<(string|undefined)[]>([]);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(true);
  const controller = useRef<AbortController|null>(null);
  const authorizationFailure=useRef(onAuthorizationFailure);
  useEffect(()=>{authorizationFailure.current=onAuthorizationFailure},[onAuthorizationFailure]);
  const load = async (request:Request) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current=abort;
    setBusy(true);setError('');setPage(null);setCurrent(request);
    try {
      const response= request.mode==='page' ? await client.listUsers(request.cursor,abort.signal) : await client.searchUsers(request.kind,request.value,abort.signal);
      if(abort.signal.aborted)return;
      setPage(response);
    } catch(e){
      if(abort.signal.aborted)return;
      if(e instanceof AdminApiError && (e.status===401||e.status===403)){authorizationFailure.current(e.status);return;}
      setError(e instanceof AdminApiError ? e.message : 'Could not load accounts. Try again.');
    } finally {if(!abort.signal.aborted)setBusy(false);}
  };
  useEffect(()=>{void load({mode:'page'});return()=>controller.current?.abort()},[client]);
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();const value=term.trim();if(!value||busy)return;
    setPrevious([]);void load({mode:'search',kind,value});
  };
  const clear=()=>{setTerm('');setPrevious([]);void load({mode:'page'})};
  const next=()=>{if(!page?.next_cursor||current.mode!=='page')return;setPrevious([...previous,current.cursor]);void load({mode:'page',cursor:page.next_cursor})};
  const back=()=>{if(!previous.length)return;const cursor=previous[previous.length-1];setPrevious(previous.slice(0,-1));void load({mode:'page',cursor})};
  return <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="directory-title">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><h1 id="directory-title" className="text-2xl font-extrabold tracking-tight">Users</h1><p className="mt-1 text-sm font-medium text-slate-600">View account details. Owner access only.</p></div>
      <button type="button" onClick={()=>void load(current)} disabled={busy} className="flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold disabled:opacity-50"><RefreshCw aria-hidden="true" size={16}/> Refresh</button>
    </div>
    <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
      <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
        <div><label htmlFor="search-kind" className="mb-1 block text-xs font-semibold text-slate-700">Search by</label><select id="search-kind" value={kind} onChange={e=>setKind(e.target.value as 'email'|'uid')} disabled={busy} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm"><option value="email">Email</option><option value="uid">Account ID</option></select></div>
        <div className="min-w-0 flex-1 basis-44"><label htmlFor="account-search" className="mb-1 block text-xs font-semibold text-slate-700">{kind==='email'?'Exact email':'Exact account ID'}</label><input id="account-search" type={kind==='email'?'email':'text'} autoComplete="off" required value={term} maxLength={kind==='email'?254:128} onChange={e=>setTerm(e.target.value)} disabled={busy} className="min-h-11 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-orange-500" /></div>
        <button type="submit" disabled={!term.trim()||busy} className="flex min-h-11 items-center gap-2 rounded-md bg-[#c2410c] px-4 text-sm font-bold text-white disabled:opacity-50"><Search aria-hidden="true" size={16}/> Search</button>
        {current.mode==='search' && <button type="button" onClick={clear} disabled={busy} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-semibold">All users</button>}
      </form>
      <div className="mt-5" aria-live="polite" aria-busy={busy}>
        {busy?<p role="status" className="py-6 text-sm font-medium text-slate-600">Loading accounts…</p>:error?<p role="alert" className="rounded-md bg-amber-50 p-3 text-sm font-medium text-amber-900">{error}</p>:page?.users.length===0?<p className="py-6 text-sm text-slate-600">No accounts found.</p>:null}
      </div>
      {page && page.users.length>0 && <ul aria-label="Accounts" className="divide-y divide-slate-100">
        {page.users.map(u=><li key={u.uid} className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-start">
          <div className="min-w-0"><p className="break-words text-sm font-bold">{u.name||'Unnamed account'}</p><p className="mt-1 break-all text-sm font-medium text-slate-600">{u.email||'No email'}</p><p className="mt-1 break-all text-xs text-slate-600">{u.uid}</p></div>
          <dl className="grid gap-2"><div><dt className="text-xs font-semibold text-slate-600">Signed up</dt><dd className="mt-0.5 text-sm font-medium">{formatDate(u.created_at)}</dd></div><div><dt className="text-xs font-semibold text-slate-600">Last sign-in</dt><dd className="mt-0.5 text-sm font-medium">{formatDate(u.last_sign_in_at)}</dd></div></dl>
          <div className="min-w-0 sm:text-right"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold '+(u.disabled?'bg-slate-100 text-slate-700':'bg-emerald-100 text-emerald-800')}>{u.disabled?'Disabled':'Enabled'}</span><p className="mt-2 text-xs font-semibold text-slate-600">Plan</p><p className="mt-0.5 text-sm font-medium">{u.plan||'Not recorded'}</p><p className="mt-1 text-xs text-slate-600">{u.email_verified?'Email verified':'Email not verified'}</p></div>
        </li>)}
      </ul>}
      {current.mode==='page' && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <span className="text-xs font-medium text-slate-600">{page? page.users.length+' accounts on this page':'Account directory'}</span><div className="flex gap-2"><button type="button" onClick={back} disabled={busy||previous.length===0} className="flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-semibold disabled:opacity-40"><ChevronLeft aria-hidden="true" size={16}/>Previous</button><button type="button" onClick={next} disabled={busy||!page?.next_cursor} className="flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-semibold disabled:opacity-40">Next<ChevronRight aria-hidden="true" size={16}/></button></div>
      </div>}
    </section>
    <p className="mt-3 text-xs font-medium text-slate-600">Times: South Africa. Last sign-in is not live activity. Plans are shown only when recorded.</p>
  </main>
}
