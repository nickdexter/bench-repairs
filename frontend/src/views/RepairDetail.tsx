import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { getRepairById } from '../services/api';
import type { Repair } from '../types/repair';
import RepairIssues from '../components/RepairIssues';
import RepairParts from '../components/RepairParts';
import RepairLog from '../components/RepairLog';

export default function RepairDetail() {
    const { repairId } = useParams<{ repairId: string }>();

    const [repair, setRepair] = useState<Repair | null>(null);
    const [loading, setLoading] = useState(true);

    const numericId = repairId ? parseInt(repairId, 10) : NaN;

    if (isNaN(numericId)) {
        return <p className="p-6 text-sm text-red-500">Invalid Repair ID</p>;
    }

    useEffect(() => {
        if (repairId) {
            getRepairById(numericId)
                .then((data) => setRepair(data))
                .catch((err) => console.error(err))
                .finally(() => setLoading(false));
        }
    }, [repairId]);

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
                    {/* Logs */}
                    <RepairLog />
                </div>
            </div>
        </div>
    )
}