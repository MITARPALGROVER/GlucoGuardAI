import { useState } from "react";
import {
    Search,
    Filter,
    ChevronLeft,
    ChevronRight,
    ArrowUpDown,
    CheckCircle2,
    AlertTriangle,
    Eye,
    Activity
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../utils/cn";
import { useEffect } from "react";
import api from "../utils/api";

import { AddPatientModal } from "../components/AddPatientModal";

export function Patients() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [patientsData, setPatientsData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const reader = new FileReader();
        reader.onload = async (e) => {
            const text = e.target?.result as string;
            const lines = text.split('\n').filter(line => line.trim() !== '');
            if (lines.length < 2) {
                setIsUploading(false);
                return;
            }

            const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
            const payloads = [];

            for (let i = 1; i < lines.length; i++) {
                const values = lines[i].split(',').map(v => v.trim());
                if (values.length !== headers.length) continue;

                const rowData: Record<string, string> = {};
                headers.forEach((header, index) => {
                    rowData[header] = values[index];
                });

                // Normalize gender: M/m → Male, F/f → Female
                const rawGender = (rowData['gender'] || '').trim();
                const genderMap: Record<string, string> = {
                    'm': 'Male', 'male': 'Male',
                    'f': 'Female', 'female': 'Female',
                };
                const gender = genderMap[rawGender.toLowerCase()] || rawGender || 'Unknown';

                // Normalize smoking history to lowercase (backend expects lowercase)
                const rawSmoke = (rowData['smoking_history'] || 'never').trim().toLowerCase();

                // Map to API payload
                payloads.push({
                    full_name: rowData['name'] || rowData['full_name'] || `Demo Patient ${Math.floor(Math.random() * 1000)}`,
                    gender,
                    age: parseFloat(rowData['age']) || 30,
                    smoking_history: rawSmoke,
                    hypertension: parseInt(rowData['hypertension']) || 0,
                    heart_disease: parseInt(rowData['heart_disease']) || 0,
                    bmi: parseFloat(rowData['bmi']) || 25.0,
                    hba1c_level: parseFloat(rowData['hba1c_level']) || 5.0,
                    blood_glucose_level: parseFloat(rowData['blood_glucose_level']) || 100
                });
            }

            try {
                // Execute truly sequentially to not overload SQLite
                for (const payload of payloads) {
                    await api.post("/patients/", payload);
                }
                await fetchPatients(); // Refresh table
            } catch (err) {
                console.error("Bulk upload failed", err);
            } finally {
                setIsUploading(false);
            }
        };
        reader.readAsText(file);
    };

    const fetchPatients = async () => {
        try {
            const response = await api.get("/patients");
            setPatientsData(response.data || []);
        } catch (error) {
            console.error("Failed to fetch patients", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const filteredPatients = patientsData.filter(patient => {
        const name = (patient.full_name || patient.name || '').toLowerCase();
        const id = String(patient.id || '');
        const matchesSearch = name.includes(searchTerm.toLowerCase()) ||
            id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "All" || patient.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "Critical": return "bg-red-50 text-red-700 border-red-200";
            case "Elevated": return "bg-orange-50 text-orange-700 border-orange-200";
            case "Moderate": return "bg-amber-50 text-amber-700 border-amber-200";
            case "Low Risk": return "bg-emerald-50 text-emerald-700 border-emerald-200";
            default: return "bg-slate-50 text-slate-700 border-slate-200";
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "Critical": return <AlertTriangle className="h-3 w-3 mr-1" />;
            case "Elevated": return <AlertTriangle className="h-3 w-3 mr-1" />;
            case "Low Risk": return <CheckCircle2 className="h-3 w-3 mr-1" />;
            default: return null;
        }
    };

    return (
        <div className="flex flex-col gap-6 font-sans">

            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 mb-1 tracking-tight">Patient Directory</h1>
                    <p className="text-sm text-slate-500">
                        Manage and monitor patient population risk profiles.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <label className={cn(
                        "flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors cursor-pointer",
                        isUploading && "opacity-50 cursor-not-allowed"
                    )}>
                        {isUploading ? (
                            <div className="h-4 w-4 rounded-full border-2 border-slate-400 border-t-transparent animate-spin"></div>
                        ) : (
                            <ArrowUpDown className="h-4 w-4" />
                        )}
                        {isUploading ? 'Uploading...' : 'Upload CSV'}
                        <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
                    </label>

                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors"
                    >
                        Add New Patient
                    </button>
                </div>
            </div>

            {/* Filters and Search Bar */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 bg-white p-4 rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100">
                <div className="relative w-full sm:w-80">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Search className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search by name or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="block w-full rounded-xl border-0 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary sm:leading-6 transition-all"
                    />
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-slate-500" />
                        <span className="text-sm font-medium text-slate-700">Status:</span>
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-xl border-0 bg-slate-50 py-2 pl-3 pr-8 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-inset focus:ring-primary sm:leading-6 transition-all font-medium"
                    >
                        <option value="All">All Patients</option>
                        <option value="Critical">Critical</option>
                        <option value="Elevated">Elevated</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Low Risk">Low Risk</option>
                    </select>
                </div>
            </div>

            {/* Table or Empty States */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24">
                    <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                    <p className="text-slate-500 font-medium">Loading patients from secure vault...</p>
                </div>
            ) : patientsData.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-24 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-primary mb-6">
                        <Activity size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No patients assigned</h3>
                    <p className="text-slate-500 max-w-md mb-8">
                        Your patient cohort is currently empty. Add a new patient to generate their clinical baseline and risk profile.
                    </p>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-6 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all hover:-translate-y-0.5"
                    >
                        + Add Your First Patient
                    </button>
                </div>
            ) : filteredPatients.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-24 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
                    <p className="text-slate-500 font-medium text-lg">No patients match your search criteria.</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden flex flex-col">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors">
                                        <div className="flex items-center gap-1">Patient Info <ArrowUpDown className="h-3 w-3" /></div>
                                    </th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors">
                                        <div className="flex items-center gap-1">Risk Score <ArrowUpDown className="h-3 w-3" /></div>
                                    </th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        Last Visit
                                    </th>
                                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        Next Action
                                    </th>
                                    <th scope="col" className="relative px-6 py-4">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-100">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                                                <p className="font-medium">Loading patients directory...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredPatients.map((patient: any) => (
                                    <tr key={patient.id} className="hover:bg-slate-50 transition-colors group">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="h-10 w-10 flex-shrink-0 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-sm">
                                                    {(patient.full_name || patient.name || '?').split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-bold text-slate-900 group-hover:text-primary transition-colors">{patient.full_name || patient.name}</div>
                                                    <div className="text-sm text-slate-500 font-medium">ID:{patient.id} • {patient.age}y • {patient.gender}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 w-full max-w-[120px]">
                                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={cn("h-full rounded-full", (patient.risk_score ?? patient.riskScore ?? 0) > 75 ? "bg-red-500" : (patient.risk_score ?? patient.riskScore ?? 0) > 50 ? "bg-orange-500" : "bg-emerald-500")}
                                                        style={{ width: `${Math.min(100, patient.risk_score ?? patient.riskScore ?? 0)}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm font-bold text-slate-700 w-8">{Math.round(patient.risk_score ?? patient.riskScore ?? 0)}%</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={cn(
                                                "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border",
                                                getStatusStyle(patient.status)
                                            )}>
                                                {getStatusIcon(patient.status)}
                                                {patient.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-medium">
                                            {patient.last_visit || patient.lastVisit || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 font-semibold">
                                            {patient.next_action || patient.nextAction || 'Review'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link to={`/patients/${patient.id}/risk`} className="p-2 text-slate-400 hover:text-primary hover:bg-blue-50 rounded-lg transition-colors" title="View Patient Profile">
                                                    <Eye className="h-4 w-4" />
                                                </Link>
                                                <Link to={`/patients/${patient.id}/simulator`} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Run Risk Simulation">
                                                    <Activity className="h-4 w-4" />
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                        <div className="text-sm text-slate-500 font-medium">
                            Showing <span className="font-bold text-slate-900">{filteredPatients.length > 0 ? 1 : 0}</span> to <span className="font-bold text-slate-900">{filteredPatients.length}</span> of <span className="font-bold text-slate-900">{patientsData.length}</span> results
                        </div>
                        <div className="flex gap-2">
                            <button className="p-2 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" disabled>
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button className="p-2 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" disabled>
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Patient Modal Workflow */}
            <AddPatientModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSuccess={fetchPatients}
            />
        </div>
    );
}
