import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search, RefreshCw, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { adminApi, AdminApiError, type AdminDirectoryPage, type AdminDirectoryUser, type AdminDirectorySummary, type AdminDirectorySummaryPage } from '../services/adminApi';
type Request = { mode: 'page'; cursor?: string } | { mode: 'search'; kind: 'uid' | 'email'; value: string };
type DirectoryClient = Pick<typeof adminApi,'listUsers'|'searchUsers'>&Partial<Pick<typeof adminApi,'listUserSummaries'|'searchUserSummaries'|'getUserDetails'>>;
const formatDate = (v: string | null) => {
  if (!v) return 'Not recorded';
  const d = new Date(v);
  return Number.isFinite(d.valueOf()) ? new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'}).format(d) : 'Not recorded';
};

export function UserDirectory({onAuthorizationFailure, client=adminApi,useSummaries=false}:{
  onAuthorizationFailure:(status:401|403)=>void;
  client?:DirectoryClient;useSummaries?:boolean;
}) {
  const [term,setTerm] = useState('');
  const [kind,setKind] = useState<'email'|'uid'>('email');
  const [page,setPage] = useState<AdminDirectoryPage|AdminDirectorySummaryPage|null>(null);
  const [current,setCurrent] = useState<Request>({mode:'page'});
  const [previous,setPrevious] = useState<(string|undefined)[]>([]);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(true);
  const controller = useRef<AbortController|null>(null);
  const dialog=useRef<HTMLDialogElement|null>(null);
  const [selected,setSelected]=useState<AdminDirectorySummary|null>(null);
  const [detail,setDetail]=useState<AdminDirectoryUser|null>(null);
  const [detailBusy,setDetailBusy]=useState(false),[detailError,setDetailError]=useState('');
  const detailController=useRef<AbortController|null>(null);
  const summaryEnabled=useSummaries&&!!client.listUserSummaries&&!!client.searchUserSummaries&&!!client.getUserDetails;
  const loadDetails=async(user:AdminDirectorySummary)=>{
    detailController.current?.abort();setDetail(null);setDetailError('');
    if(!summaryEnabled&&'created_at' in user){setDetail(user as AdminDirectoryUser);setDetailBusy(false);return;}
    if(!client.getUserDetails){setDetailError('Account details unavailable.');return;}
    const ac=new AbortController();detailController.current=ac;setDetailBusy(true);
    try{const result=await client.getUserDetails(user.uid,ac.signal);if(ac.signal.aborted)return;
      if(result.uid!==user.uid)throw Error('Account details mismatch');setSelected(result);setDetail(result);}
    catch(e){if(ac.signal.aborted)return;if(e instanceof AdminApiError&&(e.status===401||e.status===403)){authorizationFailure.current(e.status);return;}
      setDetailError(e instanceof AdminApiError?e.message:'Could not load details. Try again.');}
    finally{if(!ac.signal.aborted)setDetailBusy(false)}
  };
  const openDetails=(user:AdminDirectorySummary)=>{setSelected(user);dialog.current?.showModal();void loadDetails(user)};
  const closeDetails=()=>{detailController.current?.abort();setSelected(null);setDetail(null);setDetailBusy(false);setDetailError('')};
  const authorizationFailure=useRef(onAuthorizationFailure);
  useEffect(()=>{authorizationFailure.current=onAuthorizationFailure},[onAuthorizationFailure]);
  const load = async (request:Request) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current=abort;
    setBusy(true);setError('');setPage(null);setCurrent(request);
    try {
      const response=summaryEnabled? request.mode==='page'?await client.listUserSummaries!(request.cursor,abort.signal):await client.searchUserSummaries!(request.kind,request.value,abort.signal):request.mode==='page'?await client.listUsers(request.cursor,abort.signal):await client.searchUsers(request.kind,request.value,abort.signal);
      if(abort.signal.aborted)return;
      setPage(response);
    } catch(e){
      if(abort.signal.aborted)return;
      if(e instanceof AdminApiError && (e.status===401||e.status===403)){authorizationFailure.current(e.status);return;}
      setError(e instanceof AdminApiError ? e.message : 'Could not load accounts. Try again.');
    } finally {if(!abort.signal.aborted)setBusy(false);}
  };
  useEffect(()=>{void load({mode:'page'});return()=>{controller.current?.abort();detailController.current?.abort()}},[client,summaryEnabled]);
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();const value=term.trim();if(!value||busy)return;
    setPrevious([]);void load({mode:'search',kind,value});
  };
  const clear=()=>{setTerm('');setPrevious([]);void load({mode:'page'})};
  const next=()=>{if(!page?.next_cursor||current.mode!=='page')return;setPrevious([...previous,current.cursor]);void load({mode:'page',cursor:page.next_cursor})};
  const back=()=>{if(!previous.length)return;const cursor=previous[previous.length-1];setPrevious(previous.slice(0,-1));void load({mode:'page',cursor})};
  return <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="directory-title">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><h1 id="directory-title" className="text-2xl font-extrabold tracking-tight">People</h1><p className="mt-1 text-sm font-medium text-slate-600">Find an account and view its details.</p></div>
      <button type="button" onClick={()=>void load(current)} disabled={busy} className="flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold disabled:opacity-50"><RefreshCw aria-hidden="true" size={16}/> Refresh</button>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
        <div><label htmlFor="search-kind" className="mb-1 block text-xs font-semibold text-slate-700">Search by</label><select id="search-kind" value={kind} onChange={e=>setKind(e.target.value as 'email'|'uid')} disabled={busy} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm"><option value="email">Email</option><option value="uid">Account ID</option></select></div>
        <div className="min-w-0 flex-1 basis-44"><label htmlFor="account-search" className="mb-1 block text-xs font-semibold text-slate-700">{kind==='email'?'Exact email':'Exact account ID'}</label><input id="account-search" type={kind==='email'?'email':'text'} autoComplete="off" required value={term} maxLength={kind==='email'?254:128} onChange={e=>setTerm(e.target.value)} disabled={busy} className="min-h-11 w-full min-w-0 rounded-full border border-slate-300 bg-slate-50 px-4 text-sm font-medium focus:outline-2 focus:outline-orange-500" /></div>
        <button type="submit" disabled={!term.trim()||busy} className="flex min-h-11 items-center gap-2 rounded-md bg-[#c2410c] px-4 text-sm font-bold text-white disabled:opacity-50"><Search aria-hidden="true" size={16}/> Search</button>
        {current.mode==='search' && <button type="button" onClick={clear} disabled={busy} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-semibold">All users</button>}
      </form>
      <div className="mt-5" aria-live="polite" aria-busy={busy}>
        {busy?<p role="status" className="py-6 text-sm font-medium text-slate-600">Loading accounts…</p>:error?<p role="alert" className="rounded-md bg-amber-50 p-3 text-sm font-medium text-amber-900">{error}</p>:page?.users.length===0?<p className="py-6 text-sm text-slate-600">No accounts found.</p>:null}
      </div>
      {page && page.users.length>0 && <ul aria-label="Accounts" className="divide-y divide-slate-100">
        {page.users.map(u=><li key={u.uid}><button type="button" onClick={()=>openDetails(u)} className="grid min-h-16 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-orange-600 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
          <span className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-orange-50 text-xs font-bold text-orange-800">{(u.name||'Account').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}</span>
          <span className="min-w-0"><span className="block break-words text-sm font-bold">{u.name||'Unnamed account'}</span><span className="mt-1 hidden break-all text-xs font-medium text-slate-600 sm:block">{u.email||'No email'}</span></span></span>
          <span className="hidden text-sm font-medium text-slate-600 sm:block">{'created_at' in u?formatDate((u as AdminDirectoryUser).created_at):'View details'}</span>
          <span className="flex items-center gap-2"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold '+(u.disabled?'bg-slate-100 text-slate-700':'bg-emerald-100 text-emerald-800')}>{u.disabled?'Disabled':'Enabled'}</span><ChevronRight aria-hidden="true" size={17}/></span>
        </button></li>)}
      </ul>}
      {current.mode==='page' && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <span className="text-xs font-medium text-slate-600">{page? page.users.length+' accounts on this page':'Account directory'}</span><div className="flex gap-2"><button type="button" onClick={back} disabled={busy||previous.length===0} className="flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-semibold disabled:opacity-40"><ChevronLeft aria-hidden="true" size={16}/>Previous</button><button type="button" onClick={next} disabled={busy||!page?.next_cursor} className="flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-semibold disabled:opacity-40">Next<ChevronRight aria-hidden="true" size={16}/></button></div>
      </div>}
    </section>
    <dialog ref={dialog} aria-label="Account details" onClose={closeDetails} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 p-0 text-slate-950 shadow-xl backdrop:bg-slate-950/40">{selected&&<div className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold text-slate-600">Account details</p><h2 className="mt-1 break-words text-xl font-extrabold">{selected.name||'Unnamed account'}</h2><p className="mt-1 break-all text-sm font-medium text-slate-600">{selected.email||'No email'}</p></div><button type="button" onClick={()=>dialog.current?.close()} aria-label="Close account details" className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100"><X size={18}/></button></div>
      <span className={'mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold '+(selected.disabled?'bg-slate-100 text-slate-700':'bg-emerald-100 text-emerald-800')}>{selected.disabled?'Disabled':'Enabled'}</span>
      {detailBusy&&<p role="status" className="mt-4 text-sm font-medium text-slate-600">Loading account details…</p>}{detailError&&<div role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{detailError}<button type="button" onClick={()=>void loadDetails(selected)} className="mt-2 block min-h-10 font-bold">Retry</button></div>}{detail&&<dl className="mt-4 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4"><div><dt className="text-xs font-semibold text-slate-600">Signed up</dt><dd className="mt-1 break-words text-sm font-bold">{formatDate(detail.created_at)}</dd></div><div><dt className="text-xs font-semibold text-slate-600">Last sign-in</dt><dd className="mt-1 break-words text-sm font-bold">{formatDate(detail.last_sign_in_at)}</dd></div><div><dt className="text-xs font-semibold text-slate-600">Plan</dt><dd className="mt-1 break-words text-sm font-bold">{detail.plan||'Not recorded'}</dd></div><div><dt className="text-xs font-semibold text-slate-600">Email verification</dt><dd className="mt-1 text-sm font-bold">{detail.email_verified?'Verified':'Not verified'}</dd></div><div className="col-span-2"><dt className="text-xs font-semibold text-slate-600">Account ID</dt><dd className="mt-1 break-all text-sm font-bold">{detail.uid}</dd></div></dl>}
      <p className="mt-4 text-xs font-medium text-slate-600">Password recovery is self-service on the sign-in page.</p>
    </div>}</dialog>
    <p className="mt-3 text-xs font-medium text-slate-600">Times: South Africa. Last sign-in is not live activity. Plans are shown only when recorded.</p>
  </main>
}
