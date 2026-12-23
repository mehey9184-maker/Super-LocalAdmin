import {createRoot} from 'react-dom/client';
import {ControlCenterShell} from '../src/components/ControlCenterShell';
import {adminApi,type OverviewPeriod,type OwnerOverviewData} from '../src/services/adminApi';
import '../src/index.css';
const calls={overview:[] as number[],force:[] as boolean[],shop:0,users:0,growth:0};
let visibility:'hidden'|'visible'=location.hash==='#hidden'?'hidden':'visible';
Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
Object.assign(window,{adminCalls:calls,setTestVisibility:(value:'hidden'|'visible')=>{visibility=value;document.dispatchEvent(new Event('visibilitychange'))}});
adminApi.getOwnerOverview=async(days:OverviewPeriod,_signal?:AbortSignal,force=false):Promise<OwnerOverviewData>=>{
 calls.overview.push(days);calls.force.push(force);const end=Date.UTC(2026,11,24),series=Array.from({length:days},(_,i)=>({date:new Date(end-(days-1-i)*86400000).toISOString().slice(0,10),orders:i===days-1?2:0}));
 return {as_of:'2026-12-24T09:00:00Z',days,timezone:'Africa/Johannesburg',period_start:series[0].date,period_end:series.at(-1)!.date,profile_records:5,registered_auth_accounts:null,signup_series:null,shops:{total:3,approved_active:1,pending_review:2},orders:{total:2,pending:1,preparing:0,ready:1,collected_paid:0,cancelled:0,other:0},order_series:series};
};
adminApi.listShops=async()=>{calls.shop++;return {shops:[],pagination:{limit:25,offset:0,returned:0}}};
adminApi.listUsers=async()=>{calls.users++;return {users:[],next_cursor:null}};
createRoot(document.getElementById('root')!).render(<ControlCenterShell admin={{uid:'fixture-owner',email:'owner@example.invalid',role:'super_admin',owner_overview_enabled:true,user_directory_enabled:true,account_growth_enabled:false}} signOutPending={false} onSignOut={async()=>{}} onAuthorizationFailure={status=>{document.getElementById('root')!.textContent='Access denied '+status}}/>);
