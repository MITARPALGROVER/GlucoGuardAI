import { useState } from "react";
import { X, UserPlus, CheckCircle2 } from "lucide-react";
import api from "../utils/api";

type AddPatientModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
};

export function AddPatientModal({ isOpen, onClose, onSuccess }: AddPatientModalProps) {
    const [formData, setFormData] = useState({
        name: "",
        age: "",
        gender: "F",
        blood_glucose_level: "",
        bmi: "",
        HbA1c_level: "",
        hypertension: "0",
        heart_disease: "0",
        smoking_history: "never"
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            // Create patient directly — risk score is computed later on the Risk Assessment page
            const payload = {
                full_name: formData.name,
                gender: formData.gender,
                age: parseFloat(formData.age),
                smoking_history: formData.smoking_history,
                hypertension: parseInt(formData.hypertension),
                heart_disease: parseInt(formData.heart_disease),
                bmi: parseFloat(formData.bmi),
                hba1c_level: parseFloat(formData.HbA1c_level),
                blood_glucose_level: parseFloat(formData.blood_glucose_level)
            };

            await api.post("/patients/", payload);
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error("Failed to add patient", err);
            setError(err.response?.data?.detail || "An error occurred creating the patient.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>

            <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-primary">
                            <UserPlus size={20} className="stroke-[2.5px]" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Add New Patient</h2>
                            <p className="text-xs font-semibold text-slate-500">Enter clinical baseline metrics.</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="overflow-y-auto p-6">
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-semibold border border-red-100">
                            {error}
                        </div>
                    )}

                    <form id="add-patient-form" onSubmit={handleSubmit} className="flex flex-col gap-6">

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {/* Name */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">Full Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    required
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g. John Doe"
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                />
                            </div>

                            {/* Age */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">Age</label>
                                <input
                                    type="number"
                                    name="age"
                                    required
                                    min="1"
                                    max="120"
                                    value={formData.age}
                                    onChange={handleChange}
                                    placeholder="e.g. 45"
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                />
                            </div>

                            {/* Gender */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">Gender</label>
                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                >
                                    <option value="F">Female</option>
                                    <option value="M">Male</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            {/* Smoking History */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">Smoking History</label>
                                <select
                                    name="smoking_history"
                                    value={formData.smoking_history}
                                    onChange={handleChange}
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                >
                                    <option value="never">Never</option>
                                    <option value="former">Former</option>
                                    <option value="current">Current</option>
                                    <option value="not current">Not Current</option>
                                    <option value="ever">Ever</option>
                                    <option value="No Info">No Info</option>
                                </select>
                            </div>
                        </div>

                        <hr className="border-slate-100" />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {/* Blood Glucose */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">Blood Glucose Level</label>
                                <input
                                    type="number"
                                    name="blood_glucose_level"
                                    step="0.1"
                                    required
                                    value={formData.blood_glucose_level}
                                    onChange={handleChange}
                                    placeholder="mg/dL"
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                />
                            </div>

                            {/* HbA1c */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">HbA1c Level</label>
                                <input
                                    type="number"
                                    name="HbA1c_level"
                                    step="0.1"
                                    required
                                    value={formData.HbA1c_level}
                                    onChange={handleChange}
                                    placeholder="%"
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                />
                            </div>

                            {/* BMI */}
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-slate-700">BMI</label>
                                <input
                                    type="number"
                                    name="bmi"
                                    step="0.1"
                                    required
                                    value={formData.bmi}
                                    onChange={handleChange}
                                    placeholder="e.g. 25.4"
                                    className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                                />
                            </div>

                            {/* Conditions */}
                            <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row mt-2">
                                <label className="flex items-center gap-3 cursor-pointer group p-3 border border-slate-200 rounded-xl bg-slate-50/50 flex-1 hover:border-primary/50 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={formData.hypertension === "1"}
                                        onChange={(e) => setFormData({ ...formData, hypertension: e.target.checked ? "1" : "0" })}
                                        className="h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary"
                                    />
                                    <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900">Hypertension</span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer group p-3 border border-slate-200 rounded-xl bg-slate-50/50 flex-1 hover:border-primary/50 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={formData.heart_disease === "1"}
                                        onChange={(e) => setFormData({ ...formData, heart_disease: e.target.checked ? "1" : "0" })}
                                        className="h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary"
                                    />
                                    <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900">Heart Disease</span>
                                </label>
                            </div>
                        </div>
                    </form>
                </div>

                {/* Footer / Actions */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 rounded-xl transition-colors"
                        type="button"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="add-patient-form"
                        disabled={isLoading}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all disabled:opacity-70"
                    >
                        {isLoading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            <>
                                <CheckCircle2 size={18} />
                                Create Patient
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
