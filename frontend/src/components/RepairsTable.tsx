import { useState } from 'react'
import type { Repair, RepairStatus } from '../types/repair'
import { timeAgo } from '../utils/timeAgo'
import { Link } from 'react-router'
import { deleteRepair } from '../services/api'
import { useToast } from '../context/ToastContext'
import DeleteConfirmationModal from './DeleteConfirmationModal'

interface RepairsTableProps {
    repairs: Repair[]
    onAddClick: () => void
    onDeleted: (id: number) => void
}

const statusStyles: Record<RepairStatus, string> = {
    queue: 'text-green-700 bg-green-50 ring-green-600/20',
    in_progress: 'text-gray-600 bg-gray-50 ring-gray-500/10',
    waiting_for_parts: 'text-yellow-800 bg-yellow-50 ring-yellow-600/20',
    completed: 'text-yellow-800 bg-yellow-50 ring-yellow-600/20',
}

function classNames(...classes: string[]): string {
    return classes.filter(Boolean).join(' ')
}

export default function RepairsTable(props: RepairsTableProps) {
    const { showToast } = useToast();
    const [repairToDelete, setRepairToDelete] = useState<Repair | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    async function handleDelete() {
        if (!repairToDelete) return;
        setIsDeleting(true);
        try {
            await deleteRepair(repairToDelete.id);
            props.onDeleted(repairToDelete.id);
            showToast(`Deleted repair for ${repairToDelete.device.name} successfully`, 'success');
            setRepairToDelete(null);
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to delete repair', 'error');
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <div className="flex items-center justify-between py-6">
                <p className="text-sm text-gray-700">A list of all repairs.</p>
                <button type="button" onClick={props.onAddClick} className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">New repair</button>
            </div>
        <ul role="list" className="divide-y divide-gray-100">
            {props.repairs.map((repair) => (
                <li key={repair.id} className="flex items-center justify-between gap-x-6 py-5">

                    <div className="min-w-0">
                        <div className="flex items-start gap-x-3">
                            <p className="text-sm font-semibold leading-6 text-gray-900">{repair.device.name}</p>
                            <p
                                className={classNames(
                                    statusStyles[repair.status],
                                    'rounded-md whitespace-nowrap mt-0.5 px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset'
                                )}
                            >
                                {repair.status}
                            </p>
                        </div>
                        <div className="mt-1 flex items-center gap-x-2 text-xs leading-5 text-gray-500">
                            {repair.device.serial_number &&
                                <>
                                    <p className="whitespace-nowrap">Serial: {repair.device.serial_number}</p>
                                    <svg viewBox="0 0 2 2" className="h-0.5 w-0.5 fill-current">
                                        <circle cx={1} cy={1} r={1} />
                                    </svg>
                                </>}

                            <p className="whitespace-nowrap">
                                Created <time dateTime={repair.created_at}>{timeAgo(repair.created_at)}</time>
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-none items-center gap-x-4">
                        {<Link
                            to={`/repairs/${repair.id}`}
                            className="hidden rounded-md bg-white px-2.5 py-1.5 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:block"
                        >
                            View repair<span className="sr-only">, {repair.device_id}</span>
                        </Link>}
                        <button type="button" onClick={() => setRepairToDelete(repair)} className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">
                            Delete<span className="sr-only">, {repair.device.name}</span>
                        </button>
                    </div>
                </li>
            ))}
        </ul>
        <DeleteConfirmationModal
            isOpen={repairToDelete !== null}
            onClose={() => !isDeleting && setRepairToDelete(null)}
            onConfirm={() => void handleDelete()}
            title="Delete repair?"
            message={`Are you sure you want to delete the repair for ${repairToDelete?.device.name ?? 'this device'}? This action cannot be undone.`}
            isDeleting={isDeleting}
        />
        </div>
    )
}