import type {OverviewPeriod,OwnerOverviewData,AccountGrowthData} from './adminApi';
// Session-only aggregate values. Never put PII, credentials, or directory rows here.
const FRESH_MS=15_000, DISPLAY_MS=300_000;
type Entry<T>={data:T;received:number;invalid:boolean;day:string};
const localDay=(now:number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
export function createOwnerViewCache(now=Date.now){
 const reports=new Map<OverviewPeriod,Entry<OwnerOverviewData>>();
 let growth:Entry<AccountGrowthData>|null=null;
 const usable=<T>(e:Entry<T>|undefined|null):e is Entry<T>=>!!e&&now()>=e.received&&now()-e.received<DISPLAY_MS&&e.day===localDay(now());
 const entry=<T>(data:T):Entry<T>=>({data,received:now(),invalid:false,day:localDay(now())});
 return {
  peek(period:OverviewPeriod){const e=reports.get(period);return usable(e)?e.data:null},
  isFresh(period:OverviewPeriod){const e=reports.get(period);return usable(e)&&!e.invalid&&now()-e.received<FRESH_MS},
  put(period:OverviewPeriod,data:OwnerOverviewData){reports.set(period,entry(data))},
  invalidateOverview(){for(const e of reports.values())e.invalid=true},
  peekGrowth(){return usable(growth)?growth.data:null},
  putGrowth(data:AccountGrowthData){growth=entry(data)},
  clearGrowth(){growth=null},
  clear(){reports.clear();growth=null},
 };
}
export type OwnerViewCache=ReturnType<typeof createOwnerViewCache>;
