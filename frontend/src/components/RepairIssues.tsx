import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { PencilIcon, TrashIcon } from '@heroicons/react/20/solid';
import { createRepairIssue, deleteRepairIssue, getRepairIssues, updateRepairIssue } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { RepairIssue } from '../types/repairIssue';
import DeleteConfirmationModal from './DeleteConfirmationModal';

export default function RepairIssues() {
    const { showToast } = useToast();
    const [issues, setIssues] = useState<RepairIssue[]>([]);
    const [description, setDescription] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingDescription, setEditingDescription] = useState('');
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const { repairId: repairIdParam } = useParams<{ repairId: string }>();
    const repairId = Number(repairIdParam);

    useEffect(() => {
        getRepairIssues(repairId).then(setIssues).catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : 'Failed to load issues', 'error');
        }).finally(() => setLoading(false));
    }, [repairId]);

    async function addIssue() {
        const value = description.trim();
        if (!value) return;
        setSaving(true);
        try {
            const issue = await createRepairIssue(repairId, { description: value, is_resolved: false });
            setIssues((current) => [issue, ...current]);
            setDescription('');
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to add issue', 'error');
        } finally {
            setSaving(false);
        }
    }

    async function toggleResolved(issue: RepairIssue) {
        try {
            const updated = await updateRepairIssue(repairId, issue.id, { is_resolved: !issue.is_resolved });
            setIssues((current) => current.map((item) => item.id === issue.id ? updated : item));
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to update issue', 'error');
        }
    }

    async function saveEdit() {
        const value = editingDescription.trim();
        if (!value || editingId === null) return;
        setSaving(true);
        try {
            const updated = await updateRepairIssue(repairId, editingId, { description: value });
            setIssues((current) => current.map((item) => item.id === editingId ? updated : item));
            setEditingId(null);
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to update issue', 'error');
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (deleteId === null) return;
        setSaving(true);
        try {
            await deleteRepairIssue(repairId, deleteId);
            setIssues((current) => current.filter((item) => item.id !== deleteId));
            setDeleteId(null);
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to delete issue', 'error');
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="flex min-h-0 h-full flex-col">
            <h2 className="text-lg font-semibold">Issues</h2>
            <div className="mt-3 flex gap-2">
                <input value={description} onChange={(e) => setDescription(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void addIssue()} placeholder="Describe an issue..." className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm" />
                <button type="button" onClick={() => void addIssue()} disabled={saving} className="rounded-md bg-indigo-600 px-2 py-1 text-sm font-semibold text-white disabled:opacity-50">Add</button>
            </div>
            <div className="mt-3 min-h-0 space-y-2 overflow-y-auto">
                {loading && <p className="text-sm text-gray-500">Loading issues...</p>}
                {!loading && issues.length === 0 && <p className="text-sm text-gray-500">No issues recorded.</p>}
                {issues.map((issue) => (
                    <div key={issue.id} className="rounded-md border p-2">
                        {editingId === issue.id ? (
                            <div className="flex gap-2">
                                <input value={editingDescription} onChange={(e) => setEditingDescription(e.target.value)} className="min-w-0 flex-1 rounded border px-2 py-1 text-sm" />
                                <button type="button" onClick={() => void saveEdit()} className="text-sm text-indigo-600">Save</button>
                                <button type="button" onClick={() => setEditingId(null)} className="text-sm text-gray-500">Cancel</button>
                            </div>
                        ) : (
                            <div className="flex items-start gap-2">
                                <input type="checkbox" checked={issue.is_resolved} onChange={() => void toggleResolved(issue)} className="mt-1" />
                                <span className={`min-w-0 flex-1 text-sm ${issue.is_resolved ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{issue.description}</span>
                                <button type="button" onClick={() => { setEditingId(issue.id); setEditingDescription(issue.description); }} aria-label="Edit issue"><PencilIcon className="h-4 w-4 text-gray-500" /></button>
                                <button type="button" onClick={() => setDeleteId(issue.id)} aria-label="Delete issue"><TrashIcon className="h-4 w-4 text-gray-500 hover:text-red-600" /></button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
            <DeleteConfirmationModal isOpen={deleteId !== null} onClose={() => !saving && setDeleteId(null)} onConfirm={() => void confirmDelete()} title="Delete issue?" message="This issue will be permanently deleted." isDeleting={saving} />
        </section>
    );
}
