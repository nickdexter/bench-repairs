import type { ApiResponse } from "../types/api";
import type { Device } from "../types/device";
import type { Part } from "../types/part";
import type { Repair } from "../types/repair";
import type { RepairLog } from "../types/repairLog";
import type { RepairIssue } from "../types/repairIssue";
import type { RepairPart } from "../types/repairPart";

const API_BASE = '/api';

// DRY helper to handle fetch responses and envelope validation
async function handleResponse<T>(response: Response): Promise<T> {
    const result: ApiResponse<T> = await response.json();
    if (result.success && result.data !== undefined) {
        return result.data;
    }
    throw new Error(result.error?.message || 'API request failed');
}

// ==========================
// DEVICES API
// ==========================

export async function getDevices(): Promise<Device[]> {
    const res = await fetch(`${API_BASE}/devices`);
    return handleResponse<Device[]>(res);
}

export async function getDeviceById(id: number): Promise<Device> {
    const res = await fetch(`${API_BASE}/devices/${id}`);
    return handleResponse<Device>(res);
}

export async function createDevice(
    data: Omit<Device, 'id' | 'created_at' | 'image_url'>,
    image?: File | null,
): Promise<Device> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
        if (value !== null) {
            formData.append(key, String(value));
        } else if (key === 'serial_number') {
            formData.append(key, '');
        }
    });
    if (image) formData.append('image', image);

    const res = await fetch(`${API_BASE}/devices`, {
        method: 'POST',
        body: formData,
    });
    return handleResponse<Device>(res);
}

export async function updateDevice(
    id: number,
    data: Partial<Device>,
    image?: File | null,
    removeImage = false,
): Promise<Device> {
    if (image || removeImage) {
        const formData = new FormData();
        Object.entries(data).forEach(([key, value]) => {
            if (value !== null && value !== undefined) {
                formData.append(key, String(value));
            } else if (key === 'serial_number') {
                formData.append(key, '');
            }
        });
        if (image) formData.append('image', image);
        if (removeImage) formData.append('remove_image', 'true');

        const res = await fetch(`${API_BASE}/devices/${id}`, {
            method: 'PATCH',
            body: formData,
        });
        return handleResponse<Device>(res);
    }

    const res = await fetch(`${API_BASE}/devices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<Device>(res);
}

export async function deleteDevice(id: number | string): Promise<void> {
    const res = await fetch(`${API_BASE}/devices/${id}`, {
        method: 'DELETE',
    });
    await handleResponse<null>(res);
}

// ==========================
// REPAIRS API
// ==========================

export async function getRepairs(): Promise<Repair[]> {
    const res = await fetch(`${API_BASE}/repairs`);
    return handleResponse<Repair[]>(res);
}

export async function getRepairById(id: number): Promise<Repair> {
    const res = await fetch(`${API_BASE}/repairs/${id}`);
    return handleResponse<Repair>(res);
}

export async function createRepair(data: Omit<Repair, 'id' | 'created_at' | 'device'>): Promise<Repair> {
    const res = await fetch(`${API_BASE}/repairs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<Repair>(res);
}

export async function updateRepair(id: number, data: Partial<Repair>): Promise<Repair> {
    const res = await fetch(`${API_BASE}/repairs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<Repair>(res);
}

export async function deleteRepair(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/repairs/${id}`, {
        method: 'DELETE',
    });
    await handleResponse<null>(res);
}

// ==========================
// REPAIR LOGS API
// ==========================
export async function getRepairLogs(repairId: number): Promise<RepairLog[]> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/logs`);
    return handleResponse<RepairLog[]>(res);
}

export async function getRepairLog(repairId: number, id: number): Promise<RepairLog> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/logs/${id}`);
    return handleResponse<RepairLog>(res);
}

export async function createRepairLog(
    repairId: number,
    data: { content: string | null },
    images: File[],
): Promise<RepairLog> {
    const formData = new FormData();
    if (data.content !== null) formData.append('content', data.content);
    images.forEach((image) => formData.append('images', image));

    const res = await fetch(`${API_BASE}/repairs/${repairId}/logs`, {
        method: 'POST',
        body: formData,
    });
    return handleResponse<RepairLog>(res);
}

export async function updateRepairLog(repairId: number, id: number, data: Partial<Pick<RepairLog, 'content'>>): Promise<RepairLog> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/logs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<RepairLog>(res);
}

export async function deleteRepairLog(repairId: number, id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/logs/${id}`, {
        method: 'DELETE',
    });
    await handleResponse<RepairLog>(res);
}

// ==========================
// REPAIR ISSUES API
// ==========================
export async function getRepairIssues(repairId: number): Promise<RepairIssue[]> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/issues`);
    return handleResponse<RepairIssue[]>(res);
}

export async function getRepairIssue(repairId: number, id: number): Promise<RepairIssue> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/issues/${id}`);
    return handleResponse<RepairIssue>(res);
}

export async function createRepairIssue(repairId: number, data: Omit<RepairIssue, 'id' | 'repair_id'>): Promise<RepairIssue> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<RepairIssue>(res);
}

export async function updateRepairIssue(repairId: number, id: number, data: Partial<Pick<RepairIssue, 'description' | 'is_resolved'>>): Promise<RepairIssue> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/issues/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<RepairIssue>(res);
}

export async function deleteRepairIssue(repairId: number, id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/issues/${id}`, { method: 'DELETE' });
    await handleResponse<RepairIssue>(res);
}

// ==========================
// REPAIR PARTS API
// ==========================
export async function getRepairParts(repairId: number): Promise<RepairPart[]> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/parts`);
    return handleResponse<RepairPart[]>(res);
}

export async function getRepairPart(repairId: number, id: number): Promise<RepairPart> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/parts/${id}`);
    return handleResponse<RepairPart>(res);
}

export async function createRepairPart(repairId: number, data: { partId: number; quantity_used: number }): Promise<RepairPart> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/parts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<RepairPart>(res);
}

export async function updateRepairPart(repairId: number, id: number, data: { quantity_used: number }): Promise<RepairPart> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/parts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<RepairPart>(res);
}

export async function deleteRepairPart(repairId: number, id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/repairs/${repairId}/parts/${id}`, { method: 'DELETE' });
    await handleResponse<RepairPart>(res);
}

// ==========================
// PARTS API
// ==========================

export async function getParts(): Promise<Part[]> {
    const res = await fetch(`${API_BASE}/parts`);
    return handleResponse<Part[]>(res);
}

export async function createPart(data: Omit<Part, 'id' | 'created_at'>): Promise<Part> {
    const res = await fetch(`${API_BASE}/parts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<Part>(res);
}

export async function updatePart(id: number, data: Partial<Part>): Promise<Part> {
    const res = await fetch(`${API_BASE}/parts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<Part>(res);
}

export async function deletePart(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/parts/${id}`, {
        method: 'DELETE',
    });
    await handleResponse<null>(res);
}