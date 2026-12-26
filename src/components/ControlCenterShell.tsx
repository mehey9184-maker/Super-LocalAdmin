import { AppVersion } from "./AppVersion";
import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bike,
  ClipboardCheck,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Store,
  WalletCards,
  Users,
} from 'lucide-react';
import type { AdminIdentity } from '../services/adminApi';
import { BrandLogo } from './BrandLogo';
import {createOwnerViewCache} from '../services/ownerViewCache';
const ShopReviewQueue=lazy(()=>import('./ShopReviewQueue').then(m=>({default:m.ShopReviewQueue})));
const UserDirectory=lazy(()=>import('./UserDirectory').then(m=>({default:m.UserDirectory})));
const OwnerOverview=lazy(()=>import('./OwnerOverview').then(m=>({default:m.OwnerOverview})));

type ActiveModule = 'shops' | 'riders' | 'users' | 'overview';

interface ControlCenterShellProps {
  admin: AdminIdentity;
  signOutPending: boolean;
  onSignOut: () => Promise<void>;
  onAuthorizationFailure: (status: 401 | 403) => void;
}

interface ControlCenterModule {
  label: string;
  icon: LucideIcon;
  enabled: boolean;
  lockedReason?: string;
  key?: ActiveModule;
}

const CONTROL_CENTER_MODULES: readonly ControlCenterModule[] = [
  { label: 'Overview', icon: LayoutDashboard, enabled: false },
  { label: 'Shop Review', icon: ClipboardCheck, enabled: true, key: 'shops' },
  // Pickup-only pilot: Rider Review is visible but not available.
  { label: 'Rider Review', icon: Bike, enabled: false, lockedReason: 'Coming later · Pickup-only pilot' },
  { label: 'Merchants', icon: Store, enabled: false },
  { label: 'Orders', icon: ShoppingBag, enabled: false },

  { label: 'Finance', icon: WalletCards, enabled: false },
  { label: 'Incidents', icon: Siren, enabled: false },
  { label: 'System Health', icon: Activity, enabled: false },
  { label: 'Settings', icon: Settings, enabled: false },
];

const ModuleButton = ({
  module,
  selected,
  onSelect,
  compact = false,
}: {
  module: ControlCenterModule;
  selected: boolean;
  onSelect: (module: ActiveModule) => void;
  compact?: boolean;
}) => {
  const Icon = module.icon;

  return (
    <button
      type="button"
      disabled={!module.enabled}
      onClick={() => { if (module.enabled && module.key) onSelect(module.key); }}
      aria-current={selected ? 'page' : undefined}
      title={module.enabled ? module.label : `${module.label}: ${module.lockedReason ?? 'Backend not enabled'}`}
      className={`group flex shrink-0 items-center gap-3 rounded-md border text-left transition ${
        compact ? 'min-h-11 px-3 py-2' : 'w-full px-3 py-2.5'
      } ${
        selected
          ? 'border-orange-200 bg-orange-50 text-orange-950 shadow-sm'
          : module.enabled
          ? 'border-transparent text-inherit hover:border-white/20 hover:bg-white/5'
          : module.lockedReason && compact
          ? 'cursor-not-allowed border-transparent text-slate-600'
          : 'cursor-not-allowed border-transparent text-slate-400'
      }`}
    >
      <Icon
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 ${selected ? 'text-[#FF5A36]' : module.enabled ? 'text-orange-300' : module.lockedReason && compact ? 'text-slate-600' : 'text-slate-400'}`}
      />
      <span className="min-w-0">
        <span className="block text-xs font-bold uppercase tracking-[0.08em]">{module.label}</span>
        {!module.enabled && (!compact || module.lockedReason) ? (
          <span className={`mt-0.5 block text-[10px] font-medium ${compact ? 'text-slate-600' : 'text-slate-400'}`}>{module.lockedReason ?? 'Backend not enabled'}</span>
        ) : null}
      </span>
      {!module.enabled && (!compact || module.lockedReason) ? (
        <LockKeyhole aria-hidden="true" className="ml-auto h-3.5 w-3.5 shrink-0" />
      ) : null}
    </button>
  );
};

export const ControlCenterShell = ({
  admin,
  signOutPending,
  onSignOut,
  onAuthorizationFailure,
}: ControlCenterShellProps) => {
  const overviewCache=useMemo(()=>createOwnerViewCache(),[admin.uid]);
  useEffect(()=>{if(admin.owner_overview_enabled!==true||signOutPending)overviewCache.clear();else if(admin.account_growth_enabled!==true)overviewCache.clearGrowth()},[admin.owner_overview_enabled,admin.account_growth_enabled,signOutPending,overviewCache]);
  const authorizationFailure=useCallback((status:401|403)=>{overviewCache.clear();onAuthorizationFailure(status)},[overviewCache,onAuthorizationFailure]);
  const signOut=()=>{overviewCache.clear();return onSignOut()};
  const [activeModule, setActiveModule] = useState<ActiveModule>(admin.owner_overview_enabled === true ? 'overview' : 'shops');
  const modules: readonly ControlCenterModule[] = [
    { label: 'Overview', icon: LayoutDashboard, enabled: admin.owner_overview_enabled === true, key: 'overview' },
    ...CONTROL_CENTER_MODULES.slice(1,3),
    { label: 'Users', icon: Users, enabled: admin.user_directory_enabled === true, key: 'users' },
    ...CONTROL_CENTER_MODULES.slice(3),
  ];
  const currentModule = ((activeModule === 'users' && admin.user_directory_enabled !== true) || (activeModule === 'overview' && admin.owner_overview_enabled !== true)) ? 'shops' : activeModule;
  const title = currentModule === 'shops' ? 'Shop Review' : currentModule === 'users' ? 'Users' : currentModule === 'overview' ? 'Overview' : 'Rider Review';
  const subtitle = currentModule === 'shops' ? 'Merchant approval operations' : currentModule === 'users' ? 'Account directory' : currentModule === 'overview' ? 'Business overview' : 'Rider verification operations';

  return (
  <div className="min-h-screen bg-slate-50 text-slate-950">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200 bg-slate-950 text-white lg:flex">
      <div className="border-b border-white/10 px-6 py-6">
        <BrandLogo variant="full" size={174} textColor="#FFFFFF" />
        <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.24em] text-orange-300">
          Control Center
        </p>
      </div>

      <div className="mx-4 mt-4 flex items-center gap-3 px-3 py-2">
        <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-300" />
        <div className="min-w-0">
          <p className="text-xs font-bold text-emerald-100">Secure session</p>
          <p className="mt-0.5 text-[10px] text-emerald-200/70">Authorized by LocalEats API</p>
        </div>
      </div>

      <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-4 pb-5" aria-label="Control Center modules">
        {modules.map((module) => (
          <div key={module.label}>
            <ModuleButton module={module} selected={module.key === currentModule} onSelect={setActiveModule} />
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 min-w-0 px-2">
          <p className="truncate text-xs font-bold text-white">{admin.email ?? 'Authenticated admin'}</p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300">
            {admin.role.replace('_', ' ')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={signOutPending}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-white/35 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          {signOutPending ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </aside>

    <div className="min-w-0 lg:pl-72">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <BrandLogo variant="full" size={142} />
            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              {title}
            </p>
          </div>
          <div className="hidden min-w-0 lg:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Control Center / {title}
            </p>
            <p className="mt-1 text-sm font-extrabold text-slate-950">
              {subtitle}
            </p>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="max-w-52 truncate text-xs font-bold text-slate-900">
                {admin.email ?? 'Authenticated admin'}
              </p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                {admin.role.replace('_', ' ')} · secure
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signOutPending}
              aria-label={signOutPending ? 'Signing out' : 'Sign out'}
              className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-slate-300 px-3 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-60 lg:hidden"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              <span className="hidden sm:inline">{signOutPending ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        </div>

        <nav className="overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden" aria-label="Control Center modules">
          <div className="flex min-w-max gap-2">
            {modules.map((module) => (
              <div key={module.label}>
                <ModuleButton module={module} selected={module.key === currentModule} onSelect={setActiveModule} compact />
              </div>
            ))}
          </div>
        </nav>
      </header>

      <Suspense fallback={<p role="status" className="p-6 text-sm font-semibold text-slate-600">Loading module…</p>}>
      {currentModule === 'shops' ? (
        <ShopReviewQueue onAuthorizationFailure={authorizationFailure} onChanged={()=>overviewCache.invalidateOverview()} />
      ) : currentModule === 'overview' ? (
        <div key={admin.uid}><OwnerOverview overviewCache={overviewCache} growthEnabled={admin.account_growth_enabled===true} onAuthorizationFailure={authorizationFailure} onOpenShops={()=>setActiveModule('shops')} onOpenUsers={admin.user_directory_enabled===true?()=>setActiveModule('users'):undefined} /></div>
      ) : currentModule === 'users' ? (
        <div key={admin.uid}><UserDirectory useSummaries={admin.user_directory_summaries_enabled===true} onAuthorizationFailure={authorizationFailure} /></div>
      ) : (
        <main className="mx-auto max-w-3xl p-6" role="status"><h1 className="text-xl font-bold">Rider Review — Coming later</h1><p className="mt-2 text-sm text-slate-600">LocalEats is launching with pickup only. Rider approvals are not available during this pilot.</p></main>
      )}
      </Suspense>
      <footer className="px-4 py-5 text-center sm:px-6">
        <AppVersion />
      </footer>
    </div>
  </div>
  );
};
