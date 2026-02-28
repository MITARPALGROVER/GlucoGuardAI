import {
    Save,
    CheckCircle2,
    User,
    Calendar,
    AlertTriangle,
    ChevronUp,
    ChevronDown,
    ClipboardList,
    Activity,
    Send,
    FileText
} from "lucide-react";
import { useState, useEffect } from "react";
import api from "../utils/api";
import { cn } from "../utils/cn";

export function Reports() {
    const [expandedSections, setExpandedSections] = useState({
        medicalTests: true,
        lifestyle: true,
        followUp: false
    });

    const [patients, setPatients] = useState<any[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [patientLabs, setPatientLabs] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingLabs, setIsLoadingLabs] = useState(false);

    const [savedReportId, setSavedReportId] = useState<number | null>(null);
    const [isSavingDraft, setIsSavingDraft] = useState(false);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [draftStatus, setDraftStatus] = useState<'idle' | 'saved' | 'error'>('idle');
    const [finalizeStatus, setFinalizeStatus] = useState<'idle' | 'done' | 'error'>('idle');

    // 7-factor local risk formula (same as PatientRisk + Simulator)
    const computeRisk = (p: any, labs: any) => {
        const hba1c = labs?.hba1c_level ?? 5.5;
        const glucose = labs?.blood_glucose_level ?? 100;
        const bmi = labs?.bmi ?? 25;
        const hba1cPts = Math.min(30, (hba1c / 10.0) * 30);
        const glucosePts = Math.min(25, (glucose / 300.0) * 25);
        const bmiPts = bmi >= 30 ? 12 : bmi >= 25 ? 6 : 0;
        const htnPts = (p?.hypertension ?? 0) ? 10 : 0;
        const hdPts = (p?.heart_disease ?? 0) ? 10 : 0;
        const smoke = (p?.smoking_history || 'never').toLowerCase();
        const smokePts = smoke === 'current' ? 8 : smoke === 'former' ? 4 : 0;
        const age = p?.age ?? 40;
        const agePts = age >= 65 ? 5 : age >= 45 ? 3 : age >= 35 ? 1 : 0;
        return Math.min(100, Math.round((hba1cPts + glucosePts + bmiPts + htnPts + hdPts + smokePts + agePts) * 10) / 10);
    };

    const getRiskLabel = (score: number) =>
        score >= 75 ? 'Critical' : score >= 50 ? 'Elevated' : score >= 30 ? 'Moderate' : 'Low';

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const response = await api.get("/patients");
                const data = response.data || [];
                setPatients(data);
                if (data.length > 0) {
                    setSelectedPatientId(data[0].id);
                }
            } catch (err) {
                console.error("Error fetching patients for reports:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchPatients();
    }, []);

    // Fetch labs whenever selected patient changes
    useEffect(() => {
        if (!selectedPatientId) return;
        setIsLoadingLabs(true);
        setPatientLabs(null);
        api.get(`/patients/${selectedPatientId}/labs/latest`)
            .then(res => setPatientLabs(res.data))
            .catch(() => setPatientLabs(null))
            .finally(() => setIsLoadingLabs(false));
    }, [selectedPatientId]);

    const toggleSection = (section: keyof typeof expandedSections) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const handleSaveDraft = async () => {
        if (!selectedPatientId) return;
        setIsSavingDraft(true);
        setDraftStatus('idle');
        try {
            const activePatient = patients.find(p => p.id === selectedPatientId) || patients[0];
            const score = computeRisk(activePatient, patientLabs);
            const payload = {
                clinician_notes: `Patient ${activePatient?.full_name || activePatient?.name} exhibits a risk score of ${score}%. ` +
                    `HbA1c: ${patientLabs?.hba1c_level ?? 'N/A'}%, Blood Glucose: ${patientLabs?.blood_glucose_level ?? 'N/A'} mg/dL, BMI: ${patientLabs?.bmi ?? 'N/A'}.`,
                patient_summary: score >= 75
                    ? "High risk — immediate intervention recommended."
                    : score >= 50
                        ? "Elevated risk — close monitoring and lifestyle changes advised."
                        : "Moderate/low risk — continue preventive care and regular check-ups."
            };
            const res = await api.post(`/patients/${selectedPatientId}/reports/draft`, payload);
            setSavedReportId(res.data.id);
            setDraftStatus('saved');
            setTimeout(() => setDraftStatus('idle'), 3000);
        } catch (err) {
            console.error(err);
            setDraftStatus('error');
            setTimeout(() => setDraftStatus('idle'), 3000);
        } finally {
            setIsSavingDraft(false);
        }
    };

    const handleFinalize = async () => {
        if (!selectedPatientId || !savedReportId) return;
        setIsFinalizing(true);
        setFinalizeStatus('idle');
        try {
            await api.post(`/patients/${selectedPatientId}/reports/${savedReportId}/finalize`);
            setFinalizeStatus('done');
            setTimeout(() => setFinalizeStatus('idle'), 3000);
        } catch (err) {
            console.error(err);
            setFinalizeStatus('error');
            setTimeout(() => setFinalizeStatus('idle'), 3000);
        } finally {
            setIsFinalizing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center p-24 h-full">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                <p className="text-slate-500 font-medium">Loading Clinical Reports...</p>
            </div>
        );
    }

    const activePatient = patients.find(p => p.id === selectedPatientId) || patients[0];

    if (!activePatient) {
        return <div className="p-8">No patients found. Please add patients first.</div>;
    }

    const riskScore = computeRisk(activePatient, patientLabs);
    const riskLabel = getRiskLabel(riskScore);
    const patientName = activePatient.full_name || activePatient.name || 'Patient';
    const hba1c = patientLabs?.hba1c_level ?? null;
    const glucose = patientLabs?.blood_glucose_level ?? null;
    const bmi = patientLabs?.bmi ?? null;
    // Dynamic gauge dot: 0% = left end, 100% = right end
    // Which third of the bar is the score in?
    const gaugeSection = riskScore < 33 ? 0 : riskScore < 66 ? 1 : 2; // 0=healthy,1=caution,2=action
    const dotLeft = gaugeSection === 0
        ? `${(riskScore / 33) * 33}%`
        : gaugeSection === 1
            ? `${33 + ((riskScore - 33) / 33) * 33}%`
            : `${66 + ((riskScore - 66) / 34) * 34}%`;

    // Dynamic patient-specific recommendations
    const nutritionTip = hba1c !== null && hba1c > 6.5
        ? `HbA1c is ${hba1c}% (diabetic range). Avoid refined carbs and sugars; follow a low-GI diet.`
        : hba1c !== null && hba1c > 5.7
            ? `HbA1c is ${hba1c}% (pre-diabetic). Reduce sugar intake & increase dietary fiber.`
            : `Maintain a balanced diet rich in vegetables, lean protein and whole grains.`;
    const activityTip = bmi !== null && bmi >= 30
        ? `BMI is ${bmi.toFixed(1)} (obese). Aim for 150 min/week moderate activity; target BMI < 25.`
        : bmi !== null && bmi >= 25
            ? `BMI is ${bmi.toFixed(1)} (overweight). Daily 30-min walks can reduce risk significantly.`
            : `Maintain current activity level; aim for 30 mins of aerobic exercise daily.`;

    return (
        <div className="flex flex-col gap-6 font-sans">

            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                    <div className="flex items-baseline gap-3 mb-3">
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Clinical Report</h1>
                    </div>

                    {/* Patient selector on its own row so dropdown doesn't overlap content */}
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Select Patient</label>
                        <div className="relative w-80">
                            <select
                                className="w-full appearance-none bg-white border-2 border-slate-200 hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20 text-slate-900 text-sm rounded-xl pl-4 pr-10 py-3 font-semibold shadow-sm transition-all cursor-pointer"
                                value={selectedPatientId || ""}
                                onChange={(e) => { setSelectedPatientId(e.target.value); setSavedReportId(null); }}
                                size={1}
                            >
                                {patients.map(p => (
                                    <option key={p.id} value={p.id}>
                                        {p.full_name || p.name} (ID: {p.id})
                                    </option>
                                ))}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                                <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 shadow-sm">
                            <User className="h-4 w-4 text-slate-400" />
                            <span className="text-slate-700">{patientName} (MRN: {activePatient.id})</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 shadow-sm">
                            <Calendar className="h-4 w-4 text-slate-400" />
                            <span className="text-slate-700">Age: {activePatient.age} · {activePatient.gender}</span>
                        </div>
                        <span className={cn(
                            "px-3 py-1 rounded-full text-xs font-black tracking-wide border uppercase shadow-sm",
                            riskLabel === 'Critical' ? "bg-red-50 text-red-700 border-red-100" :
                                riskLabel === 'Elevated' ? "bg-amber-50 text-amber-700 border-amber-100" :
                                    riskLabel === 'Moderate' ? "bg-orange-50 text-orange-700 border-orange-100" :
                                        "bg-emerald-50 text-emerald-700 border-emerald-100"
                        )}>
                            {isLoadingLabs ? 'Loading...' : `${riskLabel} Risk (${Math.round(riskScore)}%)`}
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {draftStatus === 'saved' && <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">✓ Draft saved</span>}
                    {draftStatus === 'error' && <span className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">Save failed</span>}
                    {finalizeStatus === 'done' && <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">✓ Finalized!</span>}
                    <button
                        onClick={handleSaveDraft}
                        disabled={isSavingDraft || isFinalizing}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors"
                    >
                        {isSavingDraft ? <div className="h-4 w-4 rounded-full border-2 border-slate-400 border-t-transparent animate-spin"></div> : <Save className="h-4 w-4 text-slate-500" />} {isSavingDraft ? 'Saving...' : 'Save Draft'}
                    </button>
                    <button
                        onClick={handleFinalize}
                        disabled={isSavingDraft || isFinalizing || !savedReportId}
                        className={cn("flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors",
                            (!savedReportId || isFinalizing) ? "bg-slate-400 cursor-not-allowed" : "bg-primary hover:bg-blue-700"
                        )}
                    >
                        {isFinalizing ? <div className="h-4 w-4 rounded-full border-2 border-white/40 border-t-transparent animate-spin"></div> : <CheckCircle2 className="h-4 w-4" />} {isFinalizing ? 'Finalizing...' : 'Finalize Plan'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-2">

                {/* Left Column: Clinician View */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <ClipboardList className="h-6 w-6 text-primary" /> Clinician Recommended Actions
                        </h2>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                            Internal View
                        </span>
                    </div>

                    {/* Alert Box */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-red-200 p-6 flex items-start gap-6 relative overflow-hidden">
                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>

                        <div className="w-28 h-28 shrink-0 rounded-xl overflow-hidden shadow-inner bg-slate-900 flex items-end relative border-4 border-slate-800">
                            {/* Chart Mock Graphic */}
                            <div className="absolute inset-0 bg-blue-500/10"></div>
                            <div className="w-full h-full flex items-end justify-between px-2 pb-2 gap-1 opacity-80 z-10">
                                <div className="w-full bg-blue-500 rounded-t-sm h-[20%]"></div>
                                <div className="w-full bg-blue-500 rounded-t-sm h-[30%]"></div>
                                <div className="w-full bg-blue-500 rounded-t-sm h-[45%]"></div>
                                <div className="w-full bg-blue-500 rounded-t-sm h-[60%]"></div>
                                <div className="w-full bg-blue-500 rounded-t-sm h-[80%]"></div>
                                <div className="w-full bg-blue-400 rounded-t-sm h-[100%] shadow-[0_0_10px_rgba(96,165,250,0.8)]"></div>
                            </div>
                            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full z-20 stroke-blue-200 fill-none opacity-90" preserveAspectRatio="none">
                                <path d="M0 80 Q 40 70, 60 40 T 100 10" strokeWidth="2" strokeLinecap="round" />
                                <polygon points="90,10 100,10 100,20" fill="#BFDBFE" stroke="none" />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-lg font-bold flex items-center gap-2 mb-2 text-slate-800">
                                <AlertTriangle className={cn("h-5 w-5", riskLabel === 'Critical' ? "text-red-500" : "text-amber-500")} />
                                {riskLabel === 'Critical' ? "Immediate Intervention Required" : riskLabel === 'Elevated' ? "Close Monitoring Advised" : "Monitoring Recommended"}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed font-medium">
                                {isLoadingLabs ? 'Loading latest lab data...' : (
                                    <>
                                        Patient exhibits a risk score of <span className="font-bold text-slate-800">{Math.round(riskScore)}%</span> ({riskLabel} Risk).
                                        {hba1c !== null && <> HbA1c: <span className="font-bold">{hba1c}%</span>.</>}
                                        {glucose !== null && <> Blood Glucose: <span className="font-bold">{glucose} mg/dL</span>.</>}
                                        {bmi !== null && <> BMI: <span className="font-bold">{bmi?.toFixed(1)}</span>.</>}
                                    </>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Accordion 1: Medical Tests */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-200 overflow-hidden">
                        <button
                            className={cn(
                                "w-full flex items-center justify-between p-5 transition-colors",
                                expandedSections.medicalTests ? "bg-blue-50/50 border-b border-blue-100" : "hover:bg-slate-50"
                            )}
                            onClick={() => toggleSection('medicalTests')}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                    <Activity className="h-4 w-4" />
                                </div>
                                <h3 className="font-bold text-slate-800">Recommended Medical Tests</h3>
                            </div>
                            {expandedSections.medicalTests ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                        </button>

                        {expandedSections.medicalTests && (
                            <div className="p-6 flex flex-col gap-5">
                                <label className="flex items-start gap-4 cursor-pointer group">
                                    <input type="checkbox" defaultChecked className="mt-1 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">Oral Glucose Tolerance Test (OGTT)</h4>
                                        <p className="text-xs text-slate-500 font-medium">Standard 75g 2-hour protocol to confirm diagnosis.</p>
                                    </div>
                                </label>
                                <label className="flex items-start gap-4 cursor-pointer group">
                                    <input type="checkbox" defaultChecked className="mt-1 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">Lipid Profile Panel</h4>
                                        <p className="text-xs text-slate-500 font-medium">Check for dyslipidemia common in pre-diabetic patients.</p>
                                    </div>
                                </label>
                            </div>
                        )}
                    </div>

                    {/* Accordion 2: Lifestyle Interventions */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-200 overflow-hidden">
                        <button
                            className={cn(
                                "w-full flex items-center justify-between p-5 transition-colors",
                                expandedSections.lifestyle ? "bg-emerald-50/50 border-b border-emerald-100" : "hover:bg-slate-50"
                            )}
                            onClick={() => toggleSection('lifestyle')}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                    <Activity className="h-4 w-4" />
                                </div>
                                <h3 className="font-bold text-slate-800">Lifestyle Interventions</h3>
                            </div>
                            {expandedSections.lifestyle ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                        </button>

                        {expandedSections.lifestyle && (
                            <div className="p-6 flex flex-col gap-6">
                                <label className="flex items-start gap-4 cursor-pointer group">
                                    <input type="checkbox" defaultChecked className="mt-1 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">Referral to Nutritionist</h4>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Dietary Counseling</span>
                                        </div>
                                    </div>
                                </label>
                                <label className="flex items-start gap-4 cursor-pointer group">
                                    <input type="checkbox" defaultChecked className="mt-1 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">Physical Activity Prescription</h4>
                                        <p className="text-xs text-slate-500 font-medium mt-1">Goal: 150 min/week moderate intensity aerobic activity.</p>
                                    </div>
                                </label>
                            </div>
                        )}
                    </div>

                    {/* Accordion 3: Follow-up */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-200 overflow-hidden">
                        <button
                            className={cn(
                                "w-full flex items-center justify-between p-5 transition-colors",
                                expandedSections.followUp ? "bg-purple-50/50 border-b border-purple-100" : "hover:bg-slate-50"
                            )}
                            onClick={() => toggleSection('followUp')}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                                    <Calendar className="h-4 w-4" />
                                </div>
                                <h3 className="font-bold text-slate-800">Follow-up Frequency</h3>
                            </div>
                            {expandedSections.followUp ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                        </button>
                    </div>

                </div>

                {/* Right Column: Patient Report Preview */}
                <div className="lg:col-span-5 flex flex-col gap-6">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <ClipboardList className="h-6 w-6 text-primary" /> Patient-Friendly Report
                        </h2>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                            Preview
                        </span>
                    </div>

                    <div className="rounded-2xl bg-white shadow-xl shadow-slate-200/50 border border-slate-200 flex flex-col pt-6 overflow-hidden">

                        {/* Report Header */}
                        <div className="px-8 pb-6 border-b border-slate-100 flex items-start justify-between">
                            <div>
                                <h3 className="text-xl font-black text-slate-900">Your Health Summary</h3>
                                <p className="text-sm text-slate-500 mt-1 font-medium">Prepared for <span className="font-bold text-slate-700">{patientName}</span></p>
                            </div>
                            <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center shadow-md">
                                <Activity className="h-6 w-6 text-white" />
                            </div>
                        </div>

                        <div className="p-8 flex flex-col gap-8">

                            {/* Color Bar Scale */}
                            <div className="flex flex-col gap-4">
                                <div className="flex justify-between text-xs font-black text-slate-500 tracking-widest uppercase">
                                    <span>Healthy</span>
                                    <span>Caution</span>
                                    <span className="text-red-500">Action Needed</span>
                                </div>

                                <div className="w-full h-4 rounded-full flex overflow-hidden shadow-inner bg-slate-100 relative">
                                    <div className="w-1/3 bg-emerald-300"></div>
                                    <div className="w-1/3 bg-amber-300"></div>
                                    <div className="w-1/3 bg-red-500"></div>
                                    {/* Dynamic dot based on actual risk score */}
                                    <div
                                        className="absolute top-1/2 -translate-y-1/2 h-4 w-4 bg-white rounded-full shadow-md border-2 border-slate-400 transition-all duration-500"
                                        style={{ left: `calc(${dotLeft} - 8px)` }}
                                    />
                                </div>

                                <p className="text-sm font-semibold text-slate-700">
                                    Current Status: <span className={cn(
                                        "font-bold",
                                        riskLabel === 'Critical' ? "text-red-600" :
                                            riskLabel === 'Elevated' ? "text-amber-600" :
                                                riskLabel === 'Moderate' ? "text-orange-500" :
                                                    "text-emerald-600"
                                    )}>{riskLabel} Risk ({Math.round(riskScore)}%)</span>
                                </p>
                            </div>

                            {/* Recommendations Grid */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="rounded-xl bg-blue-50/80 border border-blue-100 p-5 flex flex-col items-center text-center gap-3">
                                    <div className="text-blue-600 font-bold">
                                        {/* Fork/Knife icon approximation */}
                                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" /></svg>
                                    </div>
                                    <h4 className="text-xs font-black text-blue-800 tracking-widest uppercase">Nutrition</h4>
                                    <p className="text-xs font-medium text-slate-600 leading-snug">
                                        {nutritionTip}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-5 flex flex-col items-center text-center gap-3">
                                    <div className="text-emerald-600 font-bold">
                                        {/* Walking icon approximation */}
                                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m13 14 1 7" /><path d="M13 14v-5l-2-2" /><path d="m15 22-2-1" /><path d="m20 18-3-4 1-5" /><path d="m2 10 3 4 5-1" /><path d="m2 14-1-4" /><circle cx="15" cy="4" r="1" /></svg>
                                    </div>
                                    <h4 className="text-xs font-black text-emerald-800 tracking-widest uppercase">Activity</h4>
                                    <p className="text-xs font-medium text-slate-600 leading-snug">
                                        {activityTip}
                                    </p>
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Checklist */}
                            <div>
                                <h4 className="text-xs font-black text-slate-900 tracking-widest uppercase mb-4">Next Steps Checklist</h4>
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 shadow-sm">
                                        <div className="h-6 w-6 rounded-full border-2 border-slate-300 bg-white shrink-0"></div>
                                        <span className="text-sm font-semibold text-slate-800">Schedule Lab Tests (Fasting Required)</span>
                                    </div>
                                    <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 shadow-sm">
                                        <div className="h-6 w-6 rounded-full border-2 border-slate-300 bg-white shrink-0"></div>
                                        <span className="text-sm font-semibold text-slate-800">Book Nutritionist Appointment</span>
                                    </div>
                                    <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 shadow-sm">
                                        <div className="h-6 w-6 rounded-full border-2 border-slate-300 bg-white shrink-0"></div>
                                        <span className="text-sm font-semibold text-slate-800">Review symptoms log in 2 weeks</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Report Actions */}
                        <div className="bg-slate-50/80 px-8 py-5 border-t border-slate-200 flex gap-4">
                            <button className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center gap-2">
                                <FileText className="h-4 w-4" /> Generate PDF
                            </button>
                            <button className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/20 flex items-center justify-center gap-2">
                                <Send className="h-4 w-4" /> Send to Patient
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

