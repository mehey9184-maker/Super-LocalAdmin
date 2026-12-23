import {createRoot} from 'react-dom/client';
import {OwnerOverview} from '../src/components/OwnerOverview';
import {AdminApiError,type OverviewPeriod,type OwnerOverviewData,type AccountGrowthData} from '../src/services/adminApi';
import '../src/index.css';
const calls:number[]=[];const growthCalls:number[]=[];
Object.assign(window,{overviewCalls:calls,growthCalls});
const client={
 async getAccountGrowth():Promise<AccountGrowthData>{
   growthCalls.push(1);const t=Date.UTC(2026,11,24);
   return {as_of:'2026-12-24T09:00:00Z',timezone:'Africa/Johannesburg',registered_accounts:8,disabled_accounts:1,recent_sign_ins:4,unknown_signup_dates:0,signup_series:Array.from({length:30},(_,i)=>({date:new Date(t-(29-i)*86400000).toISOString().slice(0,10),signups:i===29?3:0}))};
 },

 async getOwnerOverview(days:OverviewPeriod):Promise<OwnerOverviewData>{
  calls.push(days);
  if(location.hash==='#fail')throw new AdminApiError('offline',503);
  if(location.hash==='#revoked')throw new AdminApiError('forbidden',403);
  const end=Date.UTC(2026,11,24),series=Array.from({length:days},(_,i)=>({date:new Date(end-(days-1-i)*86400000).toISOString().slice(0,10),orders:i===days-1?2:0}));
  return {as_of:'2026-12-24T09:00:00Z',days,timezone:'Africa/Johannesburg',period_start:series[0].date,period_end:series.at(-1)!.date,profile_records:5,registered_auth_accounts:null,signup_series:null,shops:{total:3,approved_active:1,pending_review:2},orders:{total:2,pending:1,preparing:0,ready:1,collected_paid:0,cancelled:0,other:0},order_series:series};
 }
};
createRoot(document.getElementById('root')!).render(<OwnerOverview growthEnabled={true} client={client} onAuthorizationFailure={code=>{document.getElementById('root')!.textContent='Access denied '+code}} onOpenShops={()=>{document.getElementById('root')!.textContent='Shop review'}} onOpenUsers={()=>{document.getElementById('root')!.textContent='Users'}}/>);
