export interface RepairLogImage {
    id: number;
    image_url: string;
}

export interface RepairLog {
    id: number;
    repair_id: number;
    content: string | null;
    images: RepairLogImage[];
    created_at: string;
}