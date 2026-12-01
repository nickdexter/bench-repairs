import type { DeviceStatus } from '../types/device';

export const deviceStatusStyles: Record<DeviceStatus, string> = {
    acquired: 'bg-slate-50 text-slate-700 ring-slate-600/20',
    broken: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    in_repair: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    refurbished: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    listed: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    sold: 'bg-green-50 text-green-700 ring-green-600/20',
};
