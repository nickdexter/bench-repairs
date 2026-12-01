/*
  This example requires some changes to your config:
  
  ```
  // tailwind.config.js
  module.exports = {
    // ...
    plugins: [
      // ...
      require('@tailwindcss/forms'),
    ],
  }
  ```
*/
import { useEffect, useState, type SubmitEvent } from 'react';
import { useParams } from 'react-router';
import { PencilIcon, PaperClipIcon, TrashIcon } from '@heroicons/react/20/solid'
import { createRepairLog, deleteRepairLog, getRepairLogs, updateRepairLog } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { RepairLog as RepairLogEntry } from '../types/repairLog';
import DeleteConfirmationModal from './DeleteConfirmationModal';

export default function RepairLog() {
    const { repairId } = useParams<{ repairId: string }>();
    const { showToast } = useToast();
    const [logs, setLogs] = useState<RepairLogEntry[]>([]);
    const [content, setContent] = useState('');
    const [editingLogId, setEditingLogId] = useState<number | null>(null);
    const [editingContent, setEditingContent] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [logIdToDelete, setLogIdToDelete] = useState<number | null>(null);

    const parsedRepairId = repairId ? Number.parseInt(repairId, 10) : NaN;

    useEffect(() => {
        if (Number.isNaN(parsedRepairId)) {
            setIsLoading(false);
            return;
        }

        getRepairLogs(parsedRepairId)
            .then(setLogs)
            .catch((error: unknown) => {
                showToast(error instanceof Error ? error.message : 'Failed to load repair logs', 'error');
            })
            .finally(() => setIsLoading(false));
    }, [parsedRepairId]);

    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();

        const trimmedContent = content.trim();

        if (Number.isNaN(parsedRepairId)) {
            showToast('Invalid repair id. Unable to post log.', 'error');
            return;
        }

        if (!trimmedContent) {
            showToast('Log content is required.', 'error');
            return;
        }

        setIsSubmitting(true);
        try {
            const newLog = await createRepairLog(parsedRepairId, {
                content: trimmedContent,
            });
            setLogs((currentLogs) => [newLog, ...currentLogs]);
            setContent('');
            showToast('Repair log posted successfully', 'success');
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to post repair log', 'error');
        } finally {
            setIsSubmitting(false);
        }
    }

    function startEditing(log: RepairLogEntry) {
        setEditingLogId(log.id);
        setEditingContent(log.content);
    }

    function cancelEditing() {
        setEditingLogId(null);
        setEditingContent('');
    }

    async function handleUpdate(logId: number) {
        const trimmedContent = editingContent.trim();
        if (!trimmedContent) {
            showToast('Log content is required.', 'error');
            return;
        }

        setIsSubmitting(true);
        try {
            const updatedLog = await updateRepairLog(parsedRepairId, logId, { content: trimmedContent });
            setLogs((currentLogs) => currentLogs.map((log) => log.id === logId ? updatedLog : log));
            cancelEditing();
            showToast('Repair log updated successfully', 'success');
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to update repair log', 'error');
        } finally {
            setIsSubmitting(false);
        }
    }

    function requestDelete(logId: number) {
        setLogIdToDelete(logId);
    }

    async function handleDelete() {
        if (logIdToDelete === null) {
            return;
        }

        setIsDeleting(true);
        try {
            await deleteRepairLog(parsedRepairId, logIdToDelete);
            setLogs((currentLogs) => currentLogs.filter((log) => log.id !== logIdToDelete));
            setLogIdToDelete(null);
            showToast('Repair log deleted successfully', 'success');
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to delete repair log', 'error');
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="mb-4 min-h-0 flex-1 overflow-hidden rounded-lg border border-gray-200 p-3">
                <div className="h-full space-y-3 overflow-y-auto flex flex-col-reverse">
                    {isLoading && <p className="text-sm text-gray-500">Loading repair logs...</p>}
                    {!isLoading && logs.length === 0 && <p className="text-sm text-gray-500">No repair logs yet.</p>}
                    {logs.map((log) => (
                        <article key={log.id} className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
                            {editingLogId === log.id ? (
                                <div className="space-y-2">
                                    <textarea
                                        value={editingContent}
                                        onChange={(e) => setEditingContent(e.target.value)}
                                        rows={3}
                                        className="block w-full resize-none rounded-md border border-gray-300 p-2 text-sm text-gray-900 focus:border-indigo-500 focus:ring-indigo-500"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" onClick={cancelEditing} disabled={isSubmitting} className="text-sm text-gray-600 hover:text-gray-900">
                                            Cancel
                                        </button>
                                        <button type="button" onClick={() => handleUpdate(log.id)} disabled={isSubmitting} className="rounded-md bg-indigo-600 px-2 py-1 text-sm font-semibold text-white disabled:opacity-50">
                                            {isSubmitting ? 'Saving...' : 'Save'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <p className="whitespace-pre-wrap text-sm text-gray-900">{log.content}</p>
                                    <div className="mt-2 flex items-center justify-between">
                                        <time dateTime={log.created_at} className="text-xs text-gray-500">
                                            {new Date(log.created_at).toLocaleString()}
                                        </time>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => startEditing(log)} className="text-gray-500 hover:text-indigo-600" aria-label="Edit repair log">
                                                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                            <button type="button" onClick={() => requestDelete(log.id)} disabled={isDeleting} className="text-gray-500 hover:text-red-600 disabled:opacity-50" aria-label="Delete repair log">
                                                <TrashIcon className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </article>
                    ))}
                </div>
            </div>
            <form onSubmit={handleSubmit} className="relative flex shrink-0 flex-col justify-end">
                <div className="overflow-hidden rounded-lg border border-gray-300 shadow-sm focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500">
                    <label htmlFor="description" className="sr-only">
                        Description
                    </label>
                    <textarea
                        rows={2}
                        name="description"
                        id="description"
                        className="block h-32 w-full resize-none border-0 py-0 text-gray-900 placeholder:text-gray-400 focus:ring-0 sm:h-40 sm:text-sm sm:leading-6"
                        placeholder="Write a log entry..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />

                    {/* Spacer element to match the height of the toolbar */}
                    <div aria-hidden="true">
                        <div className="h-px" />
                        <div className="py-2">
                            <div className="py-px">
                                <div className="h-9" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="absolute inset-x-px bottom-0">
                    <div className="flex items-center justify-between space-x-3 border-t border-gray-200 px-2 py-2 sm:px-3">
                        <div className="flex">
                            <button
                                type="button"
                                className="group -my-2 -ml-2 inline-flex items-center rounded-full px-3 py-2 text-left text-gray-400"
                            >
                                <PaperClipIcon className="-ml-1 mr-2 h-5 w-5 group-hover:text-gray-500" aria-hidden="true" />
                                <span className="text-sm italic text-gray-500 group-hover:text-gray-600">Attach a file</span>
                            </button>
                        </div>
                        <div className="flex-shrink-0">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                            >
                                {isSubmitting ? 'Posting...' : 'Post'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
            <DeleteConfirmationModal
                isOpen={logIdToDelete !== null}
                onClose={() => {
                    if (!isDeleting) {
                        setLogIdToDelete(null);
                    }
                }}
                onConfirm={handleDelete}
                title="Delete repair log?"
                message="Are you sure you want to delete this repair log? This action cannot be undone."
                isDeleting={isDeleting}
            />
        </div>
    )
}
