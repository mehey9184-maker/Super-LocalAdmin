import { version } from "../../package.json";
export function AppVersion() {
  return <p className="text-xs font-medium text-slate-600">App version {version}</p>;
}
