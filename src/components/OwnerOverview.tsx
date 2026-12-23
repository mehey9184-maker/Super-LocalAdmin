import {useEffect,useRef,useState} from 'react';
import {Users,Store,ShoppingBag,Clock3,ChevronRight,RefreshCw,AlertTriangle} from 'lucide-react';
import {adminApi,AdminApiError,type OverviewPeriod,type OwnerOverviewData,type AccountGrowthData} from '../services/adminApi';
import {createOwnerViewCache,type OwnerViewCache} from '../services/ownerViewCache';
const card='rounded-2xl border border-slate-200 bg-white shadow-sm';
const fmt=(v:string)=>new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'}).format(new Date(v));
const localDate=(v:string)=>new Intl.DateTimeFormat('en-ZA',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
export function OwnerOverview({onAuthorizationFailure,onOpenShops,onOpenUsers,growthEnabled=false,client=adminApi,overviewCache:providedCache}:{
 onAuthorizationFailure:(status:401|403)=>void;onOpenShops:()=>void;onOpenUsers?:()=>void;growthEnabled?:boolean;overviewCache?:OwnerViewCache;client?:Pick<typeof adminApi,'getOwnerOverview'>&Partial<Pick<typeof adminApi,'getAccountGrowth'>>;
}){
 const localCache=useRef(createOwnerViewCache()),overviewCache=providedCache??localCache.current;
 const [days,setDays]=useState<OverviewPeriod>(7),[data,setData]=useState<OwnerOverviewData|null>(()=>overviewCache.peek(7)),[busy,setBusy]=useState(false),[error,setError]=useState(''),[stale,setStale]=useState(!overviewCache.isFresh(7));
 const daysRef=useRef<OverviewPeriod>(7);
 const [growth,setGrowth]=useState<AccountGrowthData|null>(()=>growthEnabled?overviewCache.peekGrowth():null),[growthBusy,setGrowthBusy]=useState(false),[growthError,setGrowthError]=useState('');
 const growthController=useRef<AbortController|null>(null);
 const controller=useRef<AbortController|null>(null),auth=useRef(onAuthorizationFailure);
 useEffect(()=>{auth.current=onAuthorizationFailure},[onAuthorizationFailure]);
 const failAuthorization=(status:401|403)=>{overviewCache.clear();setData(null);setGrowth(null);auth.current(status)};
 const load=async(period:OverviewPeriod,force=false)=>{
  controller.current?.abort();daysRef.current=period;setDays(period);setError('');
  const previous=overviewCache.peek(period);
  setData(previous);
  const isFresh=overviewCache.isFresh(period);
  setStale(!isFresh||force);
  if(document.visibilityState==='hidden'||(!force&&isFresh)){setBusy(false);return}
  const ac=new AbortController();controller.current=ac;setBusy(true);
  try{const d=await client.getOwnerOverview(period,ac.signal,force);if(!ac.signal.aborted){overviewCache.put(period,d);setData(d);setStale(false)}}
  catch(e){if(ac.signal.aborted)return;if(e instanceof AdminApiError&&(e.status===401||e.status===403)){failAuthorization(e.status);return;}
    setStale(true);setError(previous?'Refresh unavailable. Showing last verified figures.':'Overview unavailable. Refresh to try again.');}
  finally{if(!ac.signal.aborted)setBusy(false)}
 };
 useEffect(()=>{
   void load(7);
   const changed=()=>{if(document.visibilityState==='hidden'){controller.current?.abort();growthController.current?.abort();setBusy(false);setGrowthBusy(false)}else{void load(daysRef.current)}};
   document.addEventListener('visibilitychange',changed);
   return()=>{document.removeEventListener('visibilitychange',changed);controller.current?.abort();growthController.current?.abort()};
 },[client,overviewCache]);
 useEffect(()=>{if(!growthEnabled){growthController.current?.abort();overviewCache.clearGrowth();setGrowth(null);setGrowthError('');setGrowthBusy(false)}},[growthEnabled,overviewCache]);
 const refreshGrowth=async()=>{
  if(!growthEnabled||!client.getAccountGrowth||growthBusy)return;
  if(document.visibilityState==='hidden')return;
  growthController.current?.abort();const ac=new AbortController();growthController.current=ac;
  setGrowthBusy(true);setGrowthError('');
  try{const g=await client.getAccountGrowth(ac.signal);if(!ac.signal.aborted){overviewCache.putGrowth(g);setGrowth(g)}}
  catch(e){if(ac.signal.aborted)return;if(e instanceof AdminApiError&&(e.status===401||e.status===403)){failAuthorization(e.status);return}
   setGrowthError(e instanceof AdminApiError?e.message:'Account growth unavailable.')}
  finally{if(!ac.signal.aborted)setGrowthBusy(false)}
 };
 const currentGrowth=growthEnabled?growth:null;
 const signupDaily=currentGrowth?.signup_series.slice(-days)??[];
 const signupChart=days===7?signupDaily.map(x=>({date:x.date,label:localDate(x.date),n:x.signups})):Array.from({length:5},(_,i)=>signupDaily.slice(i*6,i*6+6)).filter(x=>x.length).map(g=>({date:g[0].date,label:localDate(g[0].date)+'–'+localDate(g[g.length-1].date),n:g.reduce((n,x)=>n+x.signups,0)}));
 const signupMax=Math.max(1,...signupChart.map(x=>x.n));
 const metrics=data?[
  {label:'Registered accounts',value:currentGrowth?String(currentGrowth.registered_accounts):'Not recorded',sub:currentGrowth?'Firebase accounts · '+currentGrowth.disabled_accounts+' disabled':'Profile records: '+data.profile_records,icon:Users,action:onOpenUsers},
  {label:'Approved active shops',value:String(data.shops.approved_active),sub:data.shops.total+' current shops · not opening status',icon:Store,action:onOpenShops},
  {label:'Pickup orders created',value:String(data.orders.total),sub:data.orders.collected_paid+' collected and paid',icon:ShoppingBag},
  {label:'Pending shop review',value:String(data.shops.pending_review),sub:'Current shop approval queue',icon:Clock3,action:onOpenShops},
 ]:[];
 const daily=data?.order_series??[];
 const series=days===7?daily.map(x=>({label:localDate(x.date),date:x.date,orders:x.orders})):
   Array.from({length:5},(_,i)=>daily.slice(i*6,i*6+6)).filter(x=>x.length).map(group=>({label:localDate(group[0].date)+'–'+localDate(group[group.length-1].date),date:group[0].date,orders:group.reduce((n,x)=>n+x.orders,0)}));
 const max=Math.max(1,...series.map(x=>x.orders));
 return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight">Overview</h1><p className="mt-1 text-sm font-medium text-slate-600">Your business at a glance.</p></div><button type="button" disabled={busy} onClick={()=>void load(days,true)} className="flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold disabled:opacity-50"><RefreshCw size={16}/> Refresh</button></div>
 <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div className="flex rounded-full bg-slate-100 p-1" aria-label="Report period">{([7,30]as const).map(d=><button type="button" key={d} aria-pressed={days===d} onClick={()=>{if(days!==d)void load(d)}} className={'min-h-10 rounded-full px-4 text-sm font-bold '+(days===d?'bg-white text-orange-800 shadow-sm':'text-slate-600')}>{d} days</button>)}</div>{data&&<span className="text-xs font-medium text-slate-600">{stale?'Last verified':'Updated'} {fmt(data.as_of)} SAST</span>}</div>
 {busy&&<p role="status" className="mt-5 text-sm font-semibold text-slate-600">{data?'Refreshing business records…':'Loading business records…'}</p>}
 {error&&<div role="alert" className="mt-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900"><AlertTriangle className="shrink-0" size={20}/>{error}</div>}
 {data&&<><section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Business metrics">{metrics.map(({label,value,sub,icon:Icon,action})=><div className={card+' min-w-0 p-4'} key={label}><span className="inline-grid size-9 place-items-center rounded-xl bg-orange-50 text-orange-800"><Icon size={19}/></span><p className="mt-3 text-xs font-semibold text-slate-600 sm:text-sm">{label}</p><p className="mt-1 break-words text-xl font-extrabold tabular-nums sm:text-2xl">{value}</p><p className="mt-1 text-xs font-medium text-slate-600">{sub}</p>{action&&<button type="button" onClick={action} className="mt-2 flex min-h-11 items-center gap-1 text-xs font-bold text-orange-800">View <ChevronRight size={15}/></button>}</div>)}</section>
 <section className={card+' mt-4 min-w-0 p-4 sm:p-5'}><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-extrabold">Pickup orders created</h2><p className="mt-1 text-xs font-medium text-slate-600">{localDate(data.period_start)} – {localDate(data.period_end)} · South Africa</p></div><p className="text-2xl font-extrabold tabular-nums">{data.orders.total}</p></div>
 <div className="mt-4 grid items-end gap-1 border-b border-slate-200 pb-2" style={{gridTemplateColumns:'repeat('+series.length+',minmax(0,1fr))'}} aria-label="Pickup orders by day">{series.map((entry,i)=><div className="min-w-0" key={entry.date} title={entry.label+': '+entry.orders+' orders'} aria-label={entry.label+': '+entry.orders+' orders'}><div className="flex h-28 flex-col items-center justify-end"><div className="w-3/4 max-w-12 rounded-t-md bg-orange-500" style={{height:Math.max(2,entry.orders/max*90)+'px'}}/></div><p className="mt-2 break-words text-center text-[10px] font-semibold text-slate-600">{entry.label}</p></div>)}</div>
 <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium text-slate-600"><span>{data.orders.pending} pending</span><span>{data.orders.preparing} preparing</span><span>{data.orders.ready} ready</span><span>{data.orders.cancelled} cancelled</span>{data.orders.other>0&&<span>{data.orders.other} other</span>}</div><p className="mt-2 text-xs text-slate-600">Current status of orders created in this period, not all open orders.</p></section>
 <section className={card+' mt-4 p-4 sm:p-5'}><h2 className="text-lg font-extrabold">Needs attention</h2><div className="mt-3 grid gap-2 sm:grid-cols-2"><button type="button" onClick={onOpenShops} className="min-h-11 rounded-xl border border-slate-200 px-3 text-left text-sm font-semibold">{data.shops.pending_review} shop approvals pending <ChevronRight className="inline" size={15}/></button><p className="rounded-xl bg-slate-50 p-3 text-sm font-semibold">{data.orders.pending+data.orders.preparing+data.orders.ready} pending, preparing or ready (selected period)</p></div><p className="mt-3 text-xs text-slate-600">Only verified aggregate records. System-wide health is not checked by this view.</p></section>
 <section className={card+' mt-4 p-4 sm:p-5'}><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-extrabold">Account growth</h2><p className="mt-1 text-xs font-medium text-slate-600">{currentGrowth?'Firebase signup dates · '+fmt(currentGrowth.as_of):'Not recorded yet. Profile updates are not signups.'}</p></div>{growthEnabled&&<button type="button" onClick={()=>void refreshGrowth()} disabled={growthBusy} className="min-h-11 rounded-full border border-slate-300 px-4 text-sm font-bold text-orange-800 disabled:opacity-50">{growthBusy?'Checking…':currentGrowth?'Refresh registrations':'Load registrations'}</button>}</div>
 {growthError&&<p role="alert" className="mt-3 text-sm font-medium text-amber-900">{growthError}</p>}
 {currentGrowth&&<><p className="mt-3 text-2xl font-extrabold tabular-nums">{signupChart.reduce((n,x)=>n+x.n,0)} <span className="text-sm font-semibold text-slate-600">new accounts</span></p><div className="mt-3 grid gap-2" style={{gridTemplateColumns:'repeat('+signupChart.length+',minmax(0,1fr))'}} aria-label="Account signups by date">{signupChart.map(x=><div key={x.date} className="flex min-w-0 flex-col items-center"><div className="flex h-24 w-full flex-col items-center justify-end"><span className="text-xs font-bold">{x.n}</span><div className="w-3/4 max-w-12 rounded-t-lg bg-orange-500" style={{height:Math.max(2,x.n/signupMax*72)+'px'}}/></div><span className="mt-2 break-words text-center text-[10px] font-semibold text-slate-600">{x.label}</span></div>)}</div><p className="mt-4 text-xs font-medium text-slate-600">{currentGrowth.recent_sign_ins} accounts signed in during the last 7 calendar days. This is not live activity. {currentGrowth.unknown_signup_dates>0?currentGrowth.unknown_signup_dates+' signup dates not recorded.':''}</p></>}
 {onOpenUsers&&<button type="button" onClick={onOpenUsers} className="mt-2 flex min-h-11 items-center gap-1 text-sm font-bold text-orange-800">Browse verified accounts <ChevronRight size={16}/></button>}</section></>}
 </main>
}
