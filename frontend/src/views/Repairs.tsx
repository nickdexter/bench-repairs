import { useEffect, useState } from "react";
import RepairsTable from "../components/RepairsTable";
import type { Repair } from "../types/repair";
import { getDevices, getRepairs } from "../services/api";
import type { Device } from "../types/device";
import NewRepairModal from "../components/NewRepairModal";

export default function Repairs() {
    const [repairs, setRepairs] = useState<Repair[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [devices, setDevices] = useState<Device[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchData = () => {
        Promise.all([getRepairs(), getDevices()])
            .then(([repairData, deviceData]) => {
                setRepairs(repairData);
                setDevices(deviceData);
            })
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading) return <p>Loading devices...</p>;

    return (
        <div>
            <h1 className="text-xl font-bold">Repairs</h1>
            <div className="py-6">
                <RepairsTable
                    repairs={repairs}
                    onAddClick={() => setIsModalOpen(true)}
                    onDeleted={(id) => setRepairs((current) => current.filter((repair) => repair.id !== id))}
                />
                <NewRepairModal
                    isOpen={isModalOpen}
                    devices={devices.filter((device) => !repairs.some((repair) => repair.device_id === device.id))}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={fetchData}
                />
            </div>
        </div>
    );
}