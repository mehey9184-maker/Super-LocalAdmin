import { useState, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShopReviewQueue } from '../src/components/ShopReviewQueue';
import { adminApi, AdminApiError, type AdminShop, type AdminShopListResult } from '../src/services/adminApi';
import '../src/index.css';

const shop: AdminShop={id:'fixture-shop',owner_id:'fixture-owner',name:'Fixture Shop',category:'Food',phone:null,location:null,logo_url:null,approval_status:'pending',approval_reason:null,is_active:false,created_at:'2026-12-24T09:00:00Z',description:null,latitude:null,longitude:null,opening_time:null,closing_time:null,story:null,archived_at:null};
const response:AdminShopListResult={shops:[shop],pagination:{limit:25,offset:0,returned:1}};
type Deferred<T>={signal:AbortSignal|undefined; resolve:(value:T)=>void; reject:(error:Error)=>void};
const list:Deferred<AdminShopListResult>[]=[];
const detail:Deferred<AdminShop>[]=[];
let denials=0;
adminApi.listShops=(_options,signal)=>new Promise((resolve,reject)=>list.push({signal,resolve,reject}));
adminApi.getShop=(_id,signal)=>new Promise((resolve,reject)=>detail.push({signal,resolve,reject}));
Object.assign(window,{
  fixtureCounts:()=>({list:list.length,detail:detail.length,denials}),
  fixtureAborted:(kind:'list'|'detail',i:number)=>(kind==='list'?list:detail)[i].signal?.aborted,
  fixtureListResolve:(i:number)=>list[i].resolve(response),
  fixtureDetailResolve:(i:number)=>detail[i].resolve(shop),
  fixtureDeny:(kind:'list'|'detail',i:number)=>(kind==='list'?list:detail)[i].reject(new AdminApiError('Fixture denial',403)),
});
function Fixture(){
  const [show,setShow]=useState(true);
  return <><button type="button" onClick={()=>setShow(v=>!v)}>{show?'Leave shop review':'Open shop review'}</button>
  {show&&<ShopReviewQueue onAuthorizationFailure={()=>{denials++;}}/>}</>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Fixture/></StrictMode>);
