import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { getRepairById, updateRepair } from '../services/api';
import type { Repair, RepairStatus } from '../types/repair';
import { useToast } from '../context/ToastContext';
import { formatDatabaseString } from '../utils/formatDatabaseString';
import { deviceStatusStyles } from '../utils/deviceStatusStyles';
import RepairIssues from '../components/RepairIssues';
import RepairParts from '../components/RepairParts';
import RepairLog from '../components/RepairLog';

const repairStatusOptions: RepairStatus[] = ['queue', 'in_progress', 'waiting_for_parts', 'completed'];

export default function RepairDetail() {
    const { repairId } = useParams<{ repairId: string }>();
    const { showToast } = useToast();

    const [repair, setRepair] = useState<Repair | null>(null);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<RepairStatus>('queue');

    const numericId = repairId ? parseInt(repairId, 10) : NaN;

    useEffect(() => {
        if (!repairId || Number.isNaN(numericId)) {
            return;
        }

        getRepairById(numericId)
            .then((data) => {
                setRepair(data);
                setStatus(data.status);
            })
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    }, [repairId, numericId]);

    const handleStatusChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
        if (!repair) return;

        const nextStatus = event.target.value as RepairStatus;
        if (nextStatus === repair.status) return;

        setStatus(nextStatus);

        try {
            const updatedRepair = await updateRepair(repair.id, { status: nextStatus });
            const mergedRepair: Repair = {
                ...repair,
                ...updatedRepair,
                device: updatedRepair.device ?? repair.device,
            };
            setRepair(mergedRepair);
            setStatus(mergedRepair.status);
            showToast(`Repair status updated to ${formatDatabaseString(mergedRepair.status)}`, 'success');
        } catch (error: unknown) {
            setStatus(repair.status);
            showToast(error instanceof Error ? error.message : 'Failed to update repair status', 'error');
        }
    };

    if (Number.isNaN(numericId)) return <p className="p-6 text-sm text-red-500">Invalid Repair ID</p>;
    if (loading) return <p className="p-6 text-sm text-gray-500">Loading repair details...</p>;
    if (!repair) return <p className="p-6 text-sm text-red-500">404 Repair not found.</p>;

    return (
        <div className="repair-detail flex h-full min-h-0 flex-1 flex-col overflow-hidden">
            <h1 className="shrink-0 text-xl font-bold">Repair: {repair.device.name}</h1>

            {/* 3 column wrapper */}
            <div className="repair-detail-grid mt-4 grid h-0 min-h-0 w-full flex-1 grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden md:grid-cols-2 md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:flex lg:flex-row">
                <div className="min-h-0 min-w-0 overflow-hidden border px-4 py-6 sm:px-6 md:col-start-1 md:row-start-1 lg:order-1 lg:flex-1 lg:border-r lg:px-4">
                    {/* Issues */}
                    <RepairIssues />
                </div>

                <div className="min-h-0 min-w-0 overflow-hidden border px-4 py-6 sm:px-6 md:col-start-1 md:row-start-2 lg:order-3 lg:flex-1 lg:border-l lg:px-4">
                    {/* Parts */}
                    <RepairParts />
                </div>

                <div className="flex min-h-0 min-w-0 flex-col justify-end overflow-hidden px-4 py-6 sm:px-6 md:col-start-2 md:row-span-2 md:row-start-1 lg:order-2 lg:flex-[2] lg:px-4">
                    <div className="mb-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-[0.2em] text-gray-500">Device</p>
                                <h2 className="mt-1 text-lg font-semibold text-gray-900">{repair.device.name}</h2>
                            </div>
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${deviceStatusStyles[repair.device.status]}`}>
                                {formatDatabaseString(repair.device.status)}
                            </span>
                        </div>

                        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Category</dt>
                                <dd className="mt-1 text-sm text-gray-900">{repair.device.category}</dd>
                            </div>
                            <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Serial</dt>
                                <dd className="mt-1 text-sm text-gray-900">{repair.device.serial_number || 'N/A'}</dd>
                            </div>
                        </dl>

                        <div className="mt-4">
                            <label htmlFor="repair-status" className="block text-sm font-medium text-gray-700">
                                Repair status
                            </label>
                            <select
                                id="repair-status"
                                value={status}
                                onChange={handleStatusChange}
                                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            >
                                {repairStatusOptions.map((option) => (
                                    <option key={option} value={option}>
                                        {formatDatabaseString(option)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Logs */}
                    <RepairLog />
                </div>
            </div>
        </div>
    )
}