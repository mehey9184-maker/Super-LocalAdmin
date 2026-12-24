import { useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ShopReviewQueue } from '../src/components/ShopReviewQueue';
import { adminApi, AdminApiError, type AdminShop, type AdminShopListResult, type AdminShopListOptions } from '../src/services/adminApi';
import '../src/index.css';

const shop: AdminShop={id:'demo-shop',owner_id:'demo-owner',name:'Example Kota Kitchen',category:'Street food',phone:null,location:'Fictional demo location',logo_url:null,approval_status:'pending',approval_reason:null,is_active:false,created_at:'2026-12-24T09:00:00Z',description:'A fictional shop used solely to demonstrate the request guards.',latitude:null,longitude:null,opening_time:null,closing_time:null,story:null,archived_at:null};
const page = (options:AdminShopListOptions = {}):AdminShopListResult => {
  const shops = !options.approval_status || options.approval_status==='all' || options.approval_status===shop.approval_status ? [shop] : [];
  return {shops,pagination:{limit:25,offset:0,returned:shops.length}};
};
let holdNext=false;
let pending:{signal:AbortSignal|undefined;resolve:()=>void;deny:()=>void}|null=null;
let update=()=>{};
adminApi.listShops=(options,signal)=>{
  if(!holdNext)return Promise.resolve(page(options));
  holdNext=false;
  return new Promise((resolve,reject)=>{
    pending={signal,resolve:()=>resolve(page(options)),deny:()=>reject(new AdminApiError('Example authorization denial',403))};
    signal?.addEventListener('abort',()=>update(),{once:true});
    update();
  });
};
adminApi.getShop=async()=>shop;
adminApi.transitionShopApproval=async()=>{throw new AdminApiError('Preview only. No shop approval changes are sent.',400)};
function Demo(){
  const [visible,setVisible]=useState(true);
  const [denials,setDenials]=useState(0);
  const [revision,setRevision]=useState(0);
  update=()=>setRevision(n=>n+1);
  const onAuthorizationFailure=useCallback(()=>{setDenials(n=>n+1);setVisible(false);},[]);
  const settle=(deny:boolean)=>{
    if(!pending)return;
    const request=pending;pending=null;
    deny?request.deny():request.resolve();
    update();
  };
  const state=pending?(pending.signal?.aborted?'Old request cancelled':'Waiting for demo reply'):(holdNext?'Next list request will wait':'Ready');
  return <div className="min-h-screen bg-[#F8F9FA] text-slate-950">
    <header className="border-b border-slate-200 bg-white p-4 sm:p-6" aria-label="Isolated test controls">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-wide text-orange-700">LocalEats Admin · isolated preview</p>
        <h1 className="mt-2 text-2xl font-extrabold">Safe shop review</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">Fictional shop, no live requests or changes. Open its details, then delay a refresh and leave the page. An old denial must never lock your new session.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="min-h-11 rounded-full bg-[#c2410c] px-4 font-semibold text-white disabled:opacity-50" disabled={!!pending||holdNext} onClick={()=>{holdNext=true;update()}}>Delay next refresh</button>
          <button className="min-h-11 rounded-full border border-slate-300 px-4 font-semibold" onClick={()=>setVisible(v=>!v)}>{visible?'Leave shop review':'Open shop review'}</button>
          <button className="min-h-11 rounded-full border border-slate-300 px-4 font-semibold disabled:opacity-40" disabled={!pending} onClick={()=>settle(false)}>Resolve reply</button>
          <button className="min-h-11 rounded-full border border-slate-300 px-4 font-semibold disabled:opacity-40" disabled={!pending} onClick={()=>settle(true)}>Return 403 denial</button>
        </div>
        <p className="mt-3 text-sm font-semibold" role="status" key={revision}>{state} · active-session denials: {denials}</p>
        {holdNext&&<p className="mt-1 text-sm text-slate-600">Now click Refresh in Shop Review.</p>}
        {pending?.signal?.aborted&&<p className="mt-1 text-sm text-green-700">The request was cancelled. Try returning its old denial, then reopen the review.</p>}
      </div>
    </header>
    {visible?<ShopReviewQueue onAuthorizationFailure={onAuthorizationFailure}/>:<section className="mx-auto max-w-6xl p-6">
      <h2 className="font-bold">{denials?'Current session denied. Review is locked.':'Shop review closed.'}</h2>
      <p className="mt-2 text-sm">Reopen to continue the fictional test. Stale replies should not change the denial counter.</p>
    </section>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<Demo/>);
