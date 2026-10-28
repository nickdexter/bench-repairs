import { useEffect, useState } from 'react';
import { PencilIcon, TrashIcon } from '@heroicons/react/20/solid';
import { createRepairPart, deleteRepairPart, getParts, getRepairParts, updateRepairPart } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Part } from '../types/part';
import type { RepairPart } from '../types/repairPart';
import DeleteConfirmationModal from './DeleteConfirmationModal';
import { useParams } from 'react-router';

export default function RepairParts() {
    const { showToast } = useToast();
    const { repairId: repairIdParam } = useParams<{ repairId: string }>();
    const repairId = Number(repairIdParam);
    const [parts, setParts] = useState<Part[]>([]);
    const [usedParts, setUsedParts] = useState<RepairPart[]>([]);
    const [partId, setPartId] = useState('');
    const [quantity, setQuantity] = useState('1');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingQuantity, setEditingQuantity] = useState('1');
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        Promise.all([getParts(), getRepairParts(repairId)]).then(([available, used]) => {
            setParts(available);
            setUsedParts(used);
        }).catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : 'Failed to load parts', 'error');
        }).finally(() => setLoading(false));
    }, [repairId]);

    async function addPart() {
        const selectedPartId = Number(partId);
        const usedQuantity = Number(quantity);
        if (!selectedPartId || !Number.isInteger(usedQuantity) || usedQuantity < 1) return;
        setSaving(true);
        try {
            const added = await createRepairPart(repairId, { partId: selectedPartId, quantity_used: usedQuantity });
            setUsedParts((current) => [...current, added]);
            setPartId('');
            setQuantity('1');
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to add part', 'error');
        } finally {
            setSaving(false);
        }
    }

    async function saveQuantity(id: number) {
        const value = Number(editingQuantity);
        if (!Number.isInteger(value) || value < 1) return;
        setSaving(true);
        try {
            const updated = await updateRepairPart(repairId, id, { quantity_used: value });
            setUsedParts((current) => current.map((item) => item.id === id ? updated : item));
            setEditingId(null);
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to update part', 'error');
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (deleteId === null) return;
        setSaving(true);
        try {
            await deleteRepairPart(repairId, deleteId);
            setUsedParts((current) => current.filter((item) => item.id !== deleteId));
            setDeleteId(null);
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to delete part', 'error');
        } finally {
            setSaving(false);
        }
    }

    const partName = (item: RepairPart) => parts.find((part) => part.id === item.part_id)?.name ?? `Part #${item.part_id}`;

    return (
        <section className="flex min-h-0 h-full flex-col">
            <h2 className="text-lg font-semibold">Parts Used</h2>
            <div className="mt-3 flex gap-2">
                <select value={partId} onChange={(e) => setPartId(e.target.value)} className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm">
                    <option value="">Select part...</option>
                    {parts.map((part) => <option key={part.id} value={part.id}>{part.name}</option>)}
                </select>
                <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-16 rounded-md border border-gray-300 px-2 py-1 text-sm" aria-label="Quantity used" />
                <button type="button" onClick={() => void addPart()} disabled={saving} className="rounded-md bg-indigo-600 px-2 py-1 text-sm font-semibold text-white disabled:opacity-50">Add</button>
            </div>
            <div className="mt-3 min-h-0 space-y-2 overflow-y-auto">
                {loading && <p className="text-sm text-gray-500">Loading parts...</p>}
                {!loading && usedParts.length === 0 && <p className="text-sm text-gray-500">No parts used.</p>}
                {usedParts.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                        <span className="min-w-0 flex-1">{partName(item)}</span>
                        {editingId === item.id ? (
                            <>
                                <input type="number" min="1" value={editingQuantity} onChange={(e) => setEditingQuantity(e.target.value)} className="w-16 rounded border px-2 py-1" />
                                <button type="button" onClick={() => void saveQuantity(item.id)} className="text-indigo-600">Save</button>
                                <button type="button" onClick={() => setEditingId(null)} className="text-gray-500">Cancel</button>
                            </>
                        ) : (
                            <>
                                <span>× {item.quantity_used}</span>
                                <button type="button" onClick={() => { setEditingId(item.id); setEditingQuantity(String(item.quantity_used)); }} aria-label="Edit used part"><PencilIcon className="h-4 w-4 text-gray-500" /></button>
                                <button type="button" onClick={() => setDeleteId(item.id)} aria-label="Delete used part"><TrashIcon className="h-4 w-4 text-gray-500 hover:text-red-600" /></button>
                            </>
                        )}
                    </div>
                ))}
            </div>
            <DeleteConfirmationModal isOpen={deleteId !== null} onClose={() => !saving && setDeleteId(null)} onConfirm={() => void confirmDelete()} title="Delete used part?" message="This part usage entry will be permanently deleted." isDeleting={saving} />
        </section>
    );
}
