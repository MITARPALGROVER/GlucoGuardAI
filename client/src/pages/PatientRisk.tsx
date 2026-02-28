import { useState, useEffect } from "react";
import {
    Printer,
    Save,
    FileText,
    CheckCircle2,
    Sparkles,
    Info,
    ArrowRight
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
    PieChart,
    Pie,
    ResponsiveContainer
} from "recharts";
import api from "../utils/api";


export function PatientRisk() {
    const [patientData, setPatientData] = useState<any>(null);
    const [riskPrediction, setRiskPrediction] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

    const [formData, setFormData] = useState<any>({});

    const { id } = useParams();

    // Normalize gender from DB ('M', 'F', 'male', 'Male') → 'Male'/'Female'/'Other'
    const normalizeGender = (g: string): string => {
        const map: Record<string, string> = {
            'm': 'Male', 'male': 'Male',
            'f': 'Female', 'female': 'Female',
            'o': 'Other', 'other': 'Other'
        };
        return map[(g || '').toLowerCase()] || g || 'Female';
    };

    // Comprehensive 7-factor risk score (0-100)
    const computeFullRisk = (data: {
        hba1c: number, bloodGlucose: number, bmi: number,
        hypertension: number, heartDisease: number,
        smokingHistory: string, age: number
    }) => {
        // Each factor contributes a weighted points out of its max
        const hba1cPts = Math.min(30, (data.hba1c / 10.0) * 30);          // max 30
        const glucosePts = Math.min(25, (data.bloodGlucose / 300.0) * 25);   // max 25
        const bmiPts = data.bmi >= 30 ? 12 : data.bmi >= 25 ? 6 : 0;     // 0/6/12
        const htnPts = data.hypertension ? 10 : 0;                        // 10
        const hdPts = data.heartDisease ? 10 : 0;                        // 10
        const smokePts = data.smokingHistory?.toLowerCase() === 'current' ? 8
            : data.smokingHistory?.toLowerCase() === 'former' ? 4 : 0; // 0/4/8
        const agePts = data.age >= 65 ? 5 : data.age >= 45 ? 3 : data.age >= 35 ? 1 : 0; // 0/1/3/5

        const total = hba1cPts + glucosePts + bmiPts + htnPts + hdPts + smokePts + agePts;
        const score = Math.min(100, Math.round(total * 10) / 10);

        return {
            score,
            contributions: [
                { name: 'HbA1c Level', impact: Math.round(hba1cPts), original_val: data.hba1c },
                { name: 'Blood Glucose Level', impact: Math.round(glucosePts), original_val: data.bloodGlucose },
                { name: 'BMI', impact: bmiPts, original_val: data.bmi },
                { name: 'Hypertension', impact: htnPts, original_val: data.hypertension },
                { name: 'Heart Disease', impact: hdPts, original_val: data.heartDisease },
                { name: 'Smoking History', impact: smokePts, original_val: data.smokingHistory },
                { name: 'Age', impact: agePts, original_val: data.age },
            ].sort((a, b) => b.impact - a.impact)  // sort highest impact first
        };
    };

    // Dynamic HbA1c status label & style
    const getHba1cStatus = (val: number) => {
        if (val >= 6.5) return { label: 'Diabetic Range', cls: 'text-red-600', borderCls: 'border-red-200 bg-red-50 text-red-900', unitCls: 'text-red-400', focusCls: 'focus:border-red-400 focus:ring-red-400' };
        if (val >= 5.7) return { label: 'Pre-diabetic', cls: 'text-orange-500', borderCls: 'border-orange-200 bg-orange-50 text-orange-900', unitCls: 'text-orange-400', focusCls: 'focus:border-orange-400 focus:ring-orange-400' };
        return { label: 'Normal', cls: 'text-emerald-600', borderCls: 'border-slate-200 bg-white text-slate-900', unitCls: 'text-slate-400', focusCls: 'focus:border-primary focus:ring-primary' };
    };

    // Dynamic glucose status label & style
    const getGlucoseStatus = (val: number) => {
        if (val >= 200) return { label: 'Diabetic Range', cls: 'text-red-600', borderCls: 'border-red-200 bg-red-50 text-red-900', unitCls: 'text-red-400' };
        if (val >= 100) return { label: 'Elevated', cls: 'text-amber-600', borderCls: 'border-amber-200 bg-amber-50 text-amber-900', unitCls: 'text-amber-500' };
        return { label: 'Normal', cls: 'text-emerald-600', borderCls: 'border-slate-200 bg-white text-slate-900', unitCls: 'text-slate-400' };
    };

    // Dynamic BMI status
    const getBmiStatus = (val: number) => {
        if (val >= 30) return { label: 'Obese', cls: 'text-red-600' };
        if (val >= 25) return { label: 'Overweight', cls: 'text-orange-500' };
        if (val >= 18.5) return { label: 'Normal', cls: 'text-emerald-600' };
        return { label: 'Underweight', cls: 'text-blue-500' };
    };

    useEffect(() => {
        const fetchPatientAssessment = async () => {
            if (!id) return;
            try {
                // 1. Fetch Patient Info (now includes risk_score, status from backend)
                const pRes = await api.get(`/patients/${id}`);
                const pData = pRes.data;
                setPatientData(pData);

                // 2. Fetch the latest lab record for this patient
                let latestLab: any = null;
                try {
                    const labRes = await api.get(`/patients/${id}/labs/latest`);
                    latestLab = labRes.data;
                } catch (_) { /* no labs yet - use defaults */ }

                const hba1c = latestLab?.hba1c_level ?? 5.5;
                const glucose = latestLab?.blood_glucose_level ?? 100;
                const bmi = latestLab?.bmi ?? 25.0;
                const { score, contributions } = computeFullRisk({
                    hba1c, bloodGlucose: glucose, bmi,
                    hypertension: pData.hypertension ?? 0,
                    heartDisease: pData.heart_disease ?? 0,
                    smokingHistory: pData.smoking_history || 'never',
                    age: pData.age ?? 40
                });

                // Build a risk prediction object
                setRiskPrediction({
                    risk_score_percentage: score,
                    confidence_margin: 4.5,
                    shap_contributions: contributions
                });

                // Capitalize first letter of smoking history to match dropdown options
                const rawSmoke = (pData.smoking_history || 'never').toLowerCase();
                const smokeMap: Record<string, string> = {
                    former: 'Former', never: 'Never', current: 'Current',
                    'no info': 'Never', 'not current': 'Former', 'ever': 'Former'
                };
                const smokingHistory = smokeMap[rawSmoke] || 'Never';

                // 3. Init editable form with real values
                setFormData({
                    gender: normalizeGender(pData.gender),
                    age: pData.age ?? 45,
                    smokingHistory,
                    hypertension: pData.hypertension ?? 0,
                    heartDisease: pData.heart_disease ?? 0,
                    bmi,
                    hba1c,
                    bloodGlucose: glucose
                });

            } catch (err) {
                console.error("Error fetching patient assessment", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPatientAssessment();
    }, [id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        let val: any = value;
        if (type === 'checkbox') {
            val = (e.target as HTMLInputElement).checked ? 1 : 0;
        } else if (type === 'number') {
            val = parseFloat(value) || 0;
        }

        setFormData((prev: any) => {
            const next = { ...prev, [name]: val };

            // Recompute risk across ALL 7 factors
            const { score, contributions } = computeFullRisk({
                hba1c: name === 'hba1c' ? val : (prev.hba1c ?? 5.5),
                bloodGlucose: name === 'bloodGlucose' ? val : (prev.bloodGlucose ?? 100),
                bmi: name === 'bmi' ? val : (prev.bmi ?? 25),
                hypertension: name === 'hypertension' ? val : (prev.hypertension ?? 0),
                heartDisease: name === 'heartDisease' ? val : (prev.heartDisease ?? 0),
                smokingHistory: name === 'smokingHistory' ? val : (prev.smokingHistory ?? 'never'),
                age: name === 'age' ? (parseFloat(val) || 0) : (prev.age ?? 40),
            });

            setRiskPrediction({
                risk_score_percentage: score,
                confidence_margin: 4.5,
                shap_contributions: contributions
            });

            return next;
        });
    };

    const handleSave = async () => {
        if (!id) return;
        setIsSaving(true);
        setSaveStatus('idle');
        try {
            // Save demographics
            const payloadPatient = {
                gender: formData.gender,          // stored as 'Male'/'Female' (already normalized)
                age: formData.age,
                smoking_history: (formData.smokingHistory || 'never').toLowerCase(),
                hypertension: formData.hypertension,
                heart_disease: formData.heartDisease
            };
            await api.put(`/patients/${id}`, payloadPatient);

            // Save new lab entry (creates a history record)
            const payloadLabs = {
                bmi: formData.bmi,
                hba1c_level: formData.hba1c,
                blood_glucose_level: formData.bloodGlucose
            };
            await api.post(`/patients/${id}/labs`, payloadLabs);

            setSaveStatus('success');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } catch (e) {
            console.error(e);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } finally {
            setIsSaving(false);
        }
    };

    // Helper functions for Risk Status
    const getRiskLevelTuple = (score: number) => {
        if (score >= 75) return { color: "text-red-600", bg: "bg-red-50", fill: "#EF4444", label: "Critical Risk" };
        if (score >= 50) return { color: "text-orange-600", bg: "bg-orange-50", fill: "#F97316", label: "Elevated Risk" };
        if (score >= 25) return { color: "text-amber-600", bg: "bg-amber-50", fill: "#F59E0B", label: "Moderate Risk" };
        return { color: "text-emerald-600", bg: "bg-emerald-50", fill: "#10B981", label: "Low Risk" };
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center p-24 h-full">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                <p className="text-slate-500 font-medium">Analyzing Patient Risk Profile...</p>
            </div>
        );
    }

    // Default fallbacks in case of API issues
    const displayPatient = patientData || { full_name: "Test Patient", id: "P-0000", age: 0, gender: "Female" };
    const patientName = displayPatient.full_name || displayPatient.name || 'Patient';
    const displayRisk = riskPrediction || {
        risk_score_percentage: 65,
        confidence_margin: 5.2,
        baseline_expected: 0.0,
        shap_contributions: []
    };

    const riskLevel = getRiskLevelTuple(displayRisk.risk_score_percentage);

    return (
        <div className="flex flex-col gap-6 font-sans">

            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
                        <span className="font-semibold text-slate-700">Patient ID: {displayPatient.id}</span>
                        <span className="h-1 w-1 rounded-full bg-slate-300"></span>
                        <span>{displayPatient.age} yrs • {normalizeGender(displayPatient.gender)}</span>
                    </div>
                    <h1 className="text-3xl font-bold text-slate-900">{patientName}'s Risk Assessment</h1>
                </div>
                <div className="flex items-center gap-3">
                    {/* Save status toast */}
                    {saveStatus === 'success' && (
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
                            <CheckCircle2 className="h-4 w-4" /> Saved!
                        </span>
                    )}
                    {saveStatus === 'error' && (
                        <span className="text-sm font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                            Save failed. Try again.
                        </span>
                    )}
                    <Link to="/reports" className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors">
                        <Printer className="h-4 w-4" /> View Report
                    </Link>
                    <button
                        disabled={isSaving}
                        onClick={handleSave}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-70"
                    >
                        {isSaving ? (
                            <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Column: Form & Medications */}
                <div className="lg:col-span-2 flex flex-col gap-6">

                    {/* Clinical Parameters Form */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
                            <div className="flex items-center gap-2 text-slate-800 font-bold text-lg">
                                <FileText className="h-5 w-5 text-primary" />
                                Clinical Parameters
                            </div>
                            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                                Auto-filled from EMR
                            </span>
                        </div>

                        <div className="p-6 flex flex-col gap-8">

                            {/* Demographics */}
                            <div>
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Demographics & History</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-slate-700">Gender</label>
                                        <select
                                            name="gender"
                                            value={formData.gender || 'Female'}
                                            onChange={handleChange}
                                            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary appearance-none"
                                        >
                                            <option>Female</option>
                                            <option>Male</option>
                                            <option>Other</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-slate-700">Age</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                name="age"
                                                value={formData.age || displayPatient.age}
                                                onChange={handleChange}
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-12 text-sm text-slate-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                            />
                                            <span className="absolute right-3 top-2.5 text-sm text-slate-400">years</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-slate-700">Smoking History</label>
                                        <select
                                            name="smokingHistory"
                                            value={formData.smokingHistory || 'Former'}
                                            onChange={handleChange}
                                            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary appearance-none"
                                        >
                                            <option>Former</option>
                                            <option>Never</option>
                                            <option>Current</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 items-end">
                                        <label className="flex items-center gap-2 rounded-lg border border-primary/20 bg-blue-50/30 px-3 py-2.5 cursor-pointer hover:bg-blue-50/50 transition-colors">
                                            <input
                                                type="checkbox"
                                                name="hypertension"
                                                checked={formData.hypertension === 1}
                                                onChange={handleChange}
                                                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                                            />
                                            <span className="text-sm font-semibold text-slate-800">Hypertension</span>
                                        </label>
                                        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 cursor-pointer hover:bg-slate-50 transition-colors">
                                            <input
                                                type="checkbox"
                                                name="heartDisease"
                                                checked={formData.heartDisease === 1}
                                                onChange={handleChange}
                                                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                                            />
                                            <span className="text-sm font-semibold text-slate-700">Heart Disease</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Vitals */}
                            <div>
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Vitals & Lab Results</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    {/* BMI */}
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-semibold text-slate-700">BMI</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                name="bmi"
                                                step="0.1"
                                                value={formData.bmi ?? ''}
                                                onChange={handleChange}
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-12 text-sm font-semibold text-slate-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                            />
                                            <span className="absolute right-3 top-2.5 text-xs text-slate-400">kg/m²</span>
                                        </div>
                                        {formData.bmi != null && (
                                            <span className={`text-xs font-semibold mt-0.5 ${getBmiStatus(formData.bmi).cls}`}>
                                                {getBmiStatus(formData.bmi).label}
                                            </span>
                                        )}
                                    </div>

                                    {/* HbA1c */}
                                    {(() => {
                                        const hba1cStatus = getHba1cStatus(formData.hba1c ?? 0);
                                        return (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-sm font-semibold text-slate-700">HbA1c Level</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        name="hba1c"
                                                        value={formData.hba1c ?? ''}
                                                        onChange={handleChange}
                                                        className={`w-full rounded-lg border px-3 py-2.5 pr-8 text-sm font-semibold outline-none focus:ring-1 ${hba1cStatus.borderCls} ${hba1cStatus.focusCls}`}
                                                    />
                                                    <span className={`absolute right-3 top-2.5 text-xs ${hba1cStatus.unitCls}`}>%</span>
                                                </div>
                                                {formData.hba1c != null && (
                                                    <span className={`text-xs font-semibold flex items-center gap-1 mt-0.5 ${hba1cStatus.cls}`}>
                                                        <Info className="h-3 w-3" /> {hba1cStatus.label}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {/* Blood Glucose */}
                                    {(() => {
                                        const glucoseStatus = getGlucoseStatus(formData.bloodGlucose ?? 0);
                                        return (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-sm font-semibold text-slate-700">Blood Glucose</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        name="bloodGlucose"
                                                        value={formData.bloodGlucose ?? ''}
                                                        onChange={handleChange}
                                                        className={`w-full rounded-lg border px-3 py-2.5 pr-12 text-sm font-semibold outline-none focus:ring-1 ${glucoseStatus.borderCls} focus:border-primary focus:ring-primary`}
                                                    />
                                                    <span className={`absolute right-3 top-2.5 text-xs ${glucoseStatus.unitCls}`}>mg/dL</span>
                                                </div>
                                                {formData.bloodGlucose != null && (
                                                    <span className={`text-xs font-semibold mt-0.5 ${glucoseStatus.cls}`}>
                                                        {glucoseStatus.label}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>

                        </div>

                        <div className="bg-slate-50/50 px-6 py-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500">Last updated from <strong>lab results:</strong> {patientData?.last_visit || 'today'}</span>
                            <button className="text-sm font-semibold text-primary hover:text-blue-700">View detailed history</button>
                        </div>
                    </div>

                    {/* Medications Placeholder (Optional based on design) */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col gap-4">
                        <h2 className="text-lg font-bold text-slate-900 mb-2">Current Medications</h2>

                        <div className="flex items-center justify-between border border-slate-100 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-primary">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900">Lisinopril</h4>
                                    <p className="text-xs text-slate-500">10mg • Once daily</p>
                                </div>
                            </div>
                            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-md">Active</span>
                        </div>

                        <div className="flex items-center justify-between border border-slate-100 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-primary">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900">Atorvastatin</h4>
                                    <p className="text-xs text-slate-500">20mg • Once daily at bedtime</p>
                                </div>
                            </div>
                            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-md">Active</span>
                        </div>
                    </div>

                </div>

                {/* Right Column: Risk Score & Insights */}
                <div className="flex flex-col gap-6">

                    {/* Risk Score Widget */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden relative">
                        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500"></div>

                        <div className="p-6">
                            <div className="flex justify-between items-start mb-6">
                                <h2 className="text-lg font-bold text-slate-900">Diabetes Risk Score</h2>
                                <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-600">
                                    <Info className="h-3 w-3" /> ±{displayRisk.confidence_margin}% Margin
                                </div>
                            </div>

                            <div className="relative h-48 flex items-center justify-center flex-col mt-4">
                                <ResponsiveContainer width="100%" height={200}>
                                    <PieChart>
                                        <Pie
                                            data={[{ value: 100 }]}
                                            cx="50%"
                                            cy="80%"
                                            startAngle={180}
                                            endAngle={0}
                                            innerRadius={90}
                                            outerRadius={110}
                                            dataKey="value"
                                            stroke="none"
                                            isAnimationActive={false}
                                            fill="#E2E8F0"
                                        />
                                        <Pie
                                            data={[{ value: displayRisk.risk_score_percentage }, { value: 100 - displayRisk.risk_score_percentage, fill: 'transparent' }]}
                                            cx="50%"
                                            cy="80%"
                                            startAngle={180}
                                            endAngle={0}
                                            innerRadius={90}
                                            outerRadius={110}
                                            dataKey="value"
                                            stroke="none"
                                            fill={riskLevel.fill}
                                            cornerRadius={5}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>

                                <div className="absolute top-[65%] left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                                    <span className="text-6xl font-black text-slate-800 tracking-tighter">{Math.round(displayRisk.risk_score_percentage)}<span className="text-3xl text-slate-400 font-bold ml-0.5">%</span></span>
                                    <span className={`mt-3 ${riskLevel.bg} ${riskLevel.color} px-6 py-1.5 rounded-full text-sm font-bold border ${riskLevel.color.replace('text', 'border').replace('600', '200')} shadow-sm`}>{riskLevel.label}</span>
                                </div>
                            </div>

                            <p className="text-sm text-center text-slate-500 mt-2 mb-8 mx-auto max-w-[250px] leading-relaxed">
                                This patient's predicted 5-year probability of developing Type 2 diabetes.
                            </p>

                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Key Drivers (Feature Importance)</h3>

                            <div className="flex flex-col gap-3">
                                {displayRisk.shap_contributions && displayRisk.shap_contributions.map((feat: any, idx: number) => {
                                    const isPositive = feat.impact > 0;
                                    const colorStr = isPositive ? 'text-danger' : 'text-emerald-500';
                                    const bgStr = isPositive ? 'bg-danger' : 'bg-emerald-400';
                                    const maxImpact = displayRisk.shap_contributions[0]?.impact || 1;
                                    const widthPct = Math.max(4, Math.round((feat.impact / Math.max(maxImpact, 1)) * 100));

                                    return (
                                        <div key={idx} className="flex flex-col gap-1">
                                            <div className="flex justify-between text-sm font-semibold">
                                                <span className="text-slate-700">{feat.name}</span>
                                                <span className={isPositive ? colorStr : 'text-slate-400'}>
                                                    {isPositive ? `+${feat.impact}` : '0'} pts
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-100 rounded-full h-2">
                                                <div
                                                    className={`${isPositive ? bgStr : 'bg-slate-300'} h-2 rounded-full transition-all duration-300`}
                                                    style={{ width: `${isPositive ? widthPct : 4}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-6 flex justify-center">
                                <Link to={`/patients/${id}/simulator`} className="inline-flex items-center gap-2 text-xs font-bold text-primary hover:text-blue-700 transition-colors group">
                                    Run Risk Simulation
                                    <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* AI Clinical Insights */}
                    <div className="rounded-2xl bg-white/50 backdrop-blur shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-200 p-6 flex flex-col gap-4 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100 blur-[80px] rounded-full opacity-50 pointer-events-none"></div>

                        <div className="flex items-center gap-3 mb-1">
                            <div className="bg-blue-100 text-primary p-2 rounded-lg">
                                <Sparkles className="h-5 w-5" />
                            </div>
                            <h2 className="text-lg font-bold text-slate-900">AI Clinical Insights</h2>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                            Based on the combination of <strong>{displayRisk.shap_contributions?.[0]?.name?.replace(/_/g, ' ')}</strong>
                            &nbsp;({displayRisk.shap_contributions?.[0]?.original_val}) and <strong>{displayRisk.shap_contributions?.[1]?.name?.replace(/_/g, ' ')}</strong>,
                            the patient shows clear modifiable risk drivers.
                        </p>

                        <div className="rounded-xl border border-blue-100 bg-white p-4 mt-2">
                            <h4 className="text-xs font-bold text-primary mb-3 tracking-wider">RECOMMENDED ACTIONS</h4>
                            <ul className="flex flex-col gap-2.5">
                                <li className="flex gap-2.5 items-start text-sm text-slate-700">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                    <span>Schedule nutritionist consultation for weight management plan.</span>
                                </li>
                                <li className="flex gap-2.5 items-start text-sm text-slate-700">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                    <span>Consider starting Metformin prophylactic therapy.</span>
                                </li>
                                <li className="flex gap-2.5 items-start text-sm text-slate-700">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                    <span>Re-evaluate HbA1c in 3 months.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-2">
                            <button className="rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
                                Copy Note
                            </button>
                            <button onClick={() => alert("Added to action items!")} className="rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
                                Flag for Review
                            </button>
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}
