export interface MaintenanceRow {
    id: string;
    asset_id: string;
    asset_name: string | null;
    asset_tag: string | null;
    /** Null when the viewer lacks assets.view. */
    asset_url: string | null;
    type: string;
    type_label: string;
    title: string;
    notes: string | null;
    supplier_id: string | null;
    supplier_name: string | null;
    start_date: string;
    completion_date: string | null;
    days: number;
    is_warranty: boolean;
    cost: string | null;
    status: 'open' | 'completed';
}

export type Option = { value: string; label: string };
