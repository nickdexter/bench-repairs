import { useEffect, useState } from 'react';
import { Dialog } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import type { Device } from '../types/device';
import { createRepair } from '../services/api';
import { useToast } from '../context/ToastContext';

interface NewRepairModalProps {
    isOpen: boolean;
    devices: Device[];
    onClose: () => void;
    onSuccess: () => void;
}

export default function NewRepairModal({ isOpen, devices, onClose, onSuccess }: NewRepairModalProps) {
    const { showToast } = useToast();
    const [deviceId, setDeviceId] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setDeviceId(devices[0] ? String(devices[0].id) : '');
            setDescription('');
        }
    }, [isOpen, devices]);

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!deviceId) return;

        setLoading(true);
        try {
            await createRepair({
                device_id: Number(deviceId),
                description: description.trim() || null,
                status: 'queue',
            });
            showToast('Repair created successfully', 'success');
            onSuccess();
            onClose();
        } catch (error: unknown) {
            showToast(error instanceof Error ? error.message : 'Failed to create repair', 'error');
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog as="div" className="relative z-50" open={isOpen} onClose={onClose}>
            <div className="fixed inset-0 bg-black/50" />
            <div className="fixed inset-0 z-10 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4 sm:p-0">
                    <Dialog.Panel className="relative w-full max-w-lg rounded-lg bg-white p-6 text-left shadow-xl">
                        <button type="button" onClick={onClose} disabled={loading} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
                            <span className="sr-only">Close</span>
                            <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                        </button>
                        <Dialog.Title className="text-base font-semibold text-gray-900">New Repair</Dialog.Title>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="repair-device" className="block text-sm font-medium text-gray-700">Device</label>
                                <select id="repair-device" required value={deviceId} onChange={(e) => setDeviceId(e.target.value)} disabled={loading || devices.length === 0} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                                    {devices.length === 0 && <option value="">No available devices</option>}
                                    {devices.map((device) => <option key={device.id} value={device.id}>{device.name}{device.serial_number ? ` (${device.serial_number})` : ''}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="repair-description" className="block text-sm font-medium text-gray-700">Description (optional)</label>
                                <textarea id="repair-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} disabled={loading} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button type="button" onClick={onClose} disabled={loading} className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300">Cancel</button>
                                <button type="submit" disabled={loading || devices.length === 0} className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Creating...' : 'Create Repair'}</button>
                            </div>
                        </form>
                    </Dialog.Panel>
                </div>
            </div>
        </Dialog>
    );
}
