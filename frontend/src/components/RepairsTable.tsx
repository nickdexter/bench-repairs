import { useState } from 'react'
import type { Repair, RepairStatus } from '../types/repair'
import { timeAgo } from '../utils/timeAgo'
import { Link } from 'react-router'
import { deleteRepair } from '../services/api'
import { useToast } from '../context/ToastContext'
import DeleteConfirmationModal from './DeleteConfirmationModal'
import { formatDatabaseString } from '../utils/formatDatabaseString'

interface RepairsTableProps {
    repairs: Repair[]
    onAddClick: () => void
    onDeleted: (id: number) => void
}

const statusStyles: Record<RepairStatus, string> = {
    queue: 'bg-slate-50 text-slate-700 ring-slate-600/20',
    in_progress: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    waiting_for_parts: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    completed: 'bg-green-50 text-green-700 ring-green-600/20',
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
        <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-end">
                <div className="mt-4 sm:mt-0 sm:flex-none">
                    <button
                        type="button"
                        onClick={props.onAddClick}
                        className="block rounded-md bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                        Add repair
                    </button>
                </div>
            </div>
            <div className="mt-8 flow-root">
                <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                    <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                        <table className="min-w-full divide-y divide-gray-300">
                            <thead>
                                <tr>
                                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-0">
                                        Device
                                    </th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                                        Repair Status
                                    </th>
                                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                                        Created
                                    </th>
                                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-0">
                                        <span className="sr-only">View</span>
                                    </th>
                                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-0">
                                        <span className="sr-only">Delete</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white">
                                {props.repairs.map((repair) => (
                                    <tr key={repair.id}>
                                        <td className="whitespace-nowrap py-5 pl-4 pr-3 text-sm sm:pl-0">
                                            <div className="flex items-center">
                                                <div className="h-11 w-11 flex-shrink-0">
                                                    {repair.device.image_url
                                                        ? <img className="h-11 w-11 rounded-md object-cover" src={repair.device.image_url} alt={repair.device.name} />
                                                        : <div className="h-11 w-11 rounded-md bg-gray-100" aria-label="No device image" />}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="font-medium text-gray-900">{repair.device.name}</div>
                                                    {repair.device.serial_number && (
                                                        <div className="mt-1 text-gray-500">Serial: {repair.device.serial_number}</div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-5 text-sm text-gray-500">
                                            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[repair.status]}`}>
                                                {formatDatabaseString(repair.status)}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-5 text-sm text-gray-500">
                                            <time dateTime={repair.created_at}>{timeAgo(repair.created_at)}</time>
                                        </td>
                                        <td className="relative whitespace-nowrap py-5 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                            <Link to={`/repairs/${repair.id}`} className="text-indigo-600 hover:text-indigo-900">
                                                View<span className="sr-only"> repair for {repair.device.name}</span>
                                            </Link>
                                        </td>
                                        <td className="relative whitespace-nowrap py-5 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                            <button
                                                type="button"
                                                onClick={() => setRepairToDelete(repair)}
                                                className="text-rose-600 hover:text-rose-900"
                                            >
                                                Delete<span className="sr-only"> repair for {repair.device.name}</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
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