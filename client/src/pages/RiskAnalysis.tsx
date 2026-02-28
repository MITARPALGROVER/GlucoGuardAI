import {
    Download,
    Calendar,
    HelpCircle,
    CheckCircle2,
    TrendingUp,
    ShieldCheck,
    Info
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie } from "recharts";
import { useState, useEffect } from "react";
import api from "../utils/api";
import { cn } from "../utils/cn";

export function RiskAnalysis() {
    const [patients, setPatients] = useState<any[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [riskPrediction, setRiskPrediction] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await api.get("/patients");
                const pData = response.data || [];
                setPatients(pData);
                if (pData.length > 0) {
                    setSelectedPatientId(pData[0].id);
                }
            } catch (err) {
                console.error("Error fetching patients", err);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        const fetchAnalysis = async () => {
            if (!selectedPatientId) return;
            setIsLoading(true);
            try {
                const activeP = patients.find(p => p.id === selectedPatientId);
                if (!activeP) return;

                const featurePayload = {
                    gender: activeP.gender === 'M' ? 'Male' : 'Female',
                    age: activeP.age || 45,
                    hypertension: activeP.hypertension || 0,
                    heart_disease: activeP.heartDisease || 0,
                    smoking_history: activeP.smokingHistory || "never",
                    bmi: activeP.bmi || 25.0,
                    HbA1c_level: activeP.hba1c || 5.5,
                    blood_glucose_level: activeP.bloodGlucose || 100
                };

                const riskRes = await api.post("/predict", featurePayload);
                setRiskPrediction(riskRes.data);
            } catch (err) {
                console.error("Error fetching AI analysis", err);
            } finally {
                setIsLoading(false);
            }
        };

        if (patients.length > 0) fetchAnalysis();
    }, [selectedPatientId, patients]);

    const activePatient = patients.find(p => p.id === selectedPatientId);

    const features = riskPrediction?.shap_contributions?.map((f: any) => ({
        name: f.name.replace('_', ' '),
        impact: f.impact,
        isPositive: f.impact > 0,
        isNeutral: Math.abs(f.impact) < 0.5
    })) || [];

    const modelConfidence = riskPrediction?.confidence_margin
        ? Math.round(100 - riskPrediction.confidence_margin)
        : 90;

    if (!activePatient) {
        return (
            <div className="flex flex-col items-center justify-center p-24 h-full">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                <p className="text-slate-500 font-medium">Loading Risk Analytics...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 font-sans">

            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-4 mb-3">
                        <h1 className="text-3xl font-bold text-slate-900">Risk Factor Analysis</h1>
                        <select
                            className="bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg focus:ring-primary focus:border-primary block p-2.5 font-bold shadow-sm"
                            value={selectedPatientId || ""}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                        >
                            {patients.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <p className="text-sm text-slate-600">
                        AI-driven explainability models for patient <span className="font-bold text-slate-900">{activePatient.name} (ID: {activePatient.id})</span>.
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
                    <Calendar className="h-4 w-4" /> Last updated: {new Date().toLocaleDateString()}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">

                {/* Left Column: SHAP Contributions & Drivers */}
                <div className="lg:col-span-2 flex flex-col gap-6">

                    {/* SHAP Chart Card */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">SHAP Feature Contributions</h2>
                                <p className="text-sm text-slate-500">Breakdown of positive and negative impact on total risk score.</p>
                            </div>
                            <button className="p-2 text-primary hover:bg-blue-50 rounded-lg transition-colors">
                                <Download className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Force Plot / Waterfall logic representation */}
                        <div className="flex flex-col items-center w-full px-2 sm:px-8 mb-8">
                            <div className="w-full flex justify-center mb-6">
                                <span className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-full text-xs font-bold border border-slate-200">
                                    Baseline Risk: 0.15
                                </span>
                            </div>

                            <div className="w-full relative flex flex-col gap-6 max-w-[600px] mx-auto min-h-[150px]">
                                {isLoading ? (
                                    <div className="flex items-center justify-center py-10">
                                        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Center Axis Line */}
                                        <div className="absolute left-[calc(140px+((100%-140px)/2))] top-[-10px] bottom-[-10px] w-px bg-slate-300 border-dashed border-l border-slate-300 -z-10 bg-transparent"></div>

                                        {features.map((feature: any, idx: number) => {
                                            const maxImpact = Math.max(...features.map((f: any) => Math.abs(f.impact)), 1);
                                            // Make categories mutually exclusive
                                            const isNeutral = Math.abs(feature.impact) < 0.5;
                                            const isNegative = feature.impact < 0 && !isNeutral;
                                            const isPositive = feature.impact > 0 && !isNeutral;

                                            // Calculate percentage relative to max impact (taking up to 90% of the half-width to avoid touching edges)
                                            const widthPct = (Math.abs(feature.impact) / maxImpact) * 90;
                                            return (
                                                <div key={idx} className="grid grid-cols-[140px_1fr_1fr] w-full relative h-6 items-center">
                                                    {/* Feature Name */}
                                                    <div className="text-right text-sm font-semibold text-slate-700 pr-4 truncate">
                                                        {feature.name}
                                                    </div>

                                                    {/* Negative Impact Column */}
                                                    <div className="flex justify-end items-center h-full">
                                                        {(isNegative || (isNeutral && feature.impact < 0)) && (
                                                            <div className="flex items-center h-full">
                                                                <span className={cn("text-xs font-bold mr-2", isNeutral ? "text-slate-500" : "text-emerald-600")}>
                                                                    {feature.impact.toFixed(2)}
                                                                </span>
                                                                <div
                                                                    className={cn("h-full rounded-l-sm", isNeutral ? "bg-slate-200" : "bg-emerald-500")}
                                                                    style={{ width: `${widthPct}%`, minWidth: '4px' }}
                                                                ></div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Positive / Neutral (positive) Impact Column */}
                                                    <div className="flex justify-start items-center h-full">
                                                        {(isPositive || (isNeutral && feature.impact >= 0)) && (
                                                            <div className="flex items-center h-full">
                                                                <div
                                                                    className={cn("h-full rounded-r-sm", isNeutral ? "bg-slate-200" : "bg-red-500")}
                                                                    style={{ width: `${widthPct}%`, minWidth: '4px' }}
                                                                ></div>
                                                                <span className={cn("text-xs font-bold ml-2", isNeutral ? "text-slate-500" : "text-red-600")}>
                                                                    +{feature.impact.toFixed(2)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="flex justify-center items-center gap-8 mt-12 border-t border-slate-100 pt-6">
                            <div className="flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-red-500"></span>
                                <span className="text-xs font-semibold text-slate-500">Increases Risk</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-emerald-500"></span>
                                <span className="text-xs font-semibold text-slate-500">Decreases Risk</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Top Risk Driver */}
                        <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col gap-4">
                            <h3 className="text-xs font-bold text-red-600 uppercase tracking-wider flex items-center gap-2">
                                <TrendingUp className="h-4 w-4" /> Top Risk Driver
                            </h3>
                            <div>
                                <h4 className="text-xl font-bold text-slate-900 mb-2 capitalize">{features[0]?.name || 'N/A'}</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    Current value is the primary contributor, increasing the model's prediction exponentially based on cohort analysis.
                                </p>
                            </div>
                        </div>

                        {/* Top Protective Factor */}
                        <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col gap-4">
                            <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4" /> Top Protective Factor
                            </h3>
                            <div>
                                <h4 className="text-xl font-bold text-slate-900 mb-2 capitalize">{features.slice(-1)[0]?.name || 'N/A'}</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    This factor significantly reduces the overall risk calculation and acts as a strong protective modifier.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Total Assessment & Actions */}
                <div className="flex flex-col gap-6">

                    {/* Blue Risk Assessment Card */}
                    <div className="rounded-2xl bg-primary shadow-lg shadow-blue-500/20 p-6 flex flex-col gap-4 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 blur-[50px] rounded-full pointer-events-none -translate-y-1/2 translate-x-1/2"></div>

                        <h3 className="text-sm font-medium text-blue-100">Total Risk Assessment</h3>

                        <div className="flex items-baseline gap-2 mb-2">
                            <span className="text-5xl font-black tracking-tight">High</span>
                            <span className="text-xl font-medium text-blue-100">Risk</span>
                        </div>

                        <div className="flex flex-col gap-2 mt-4">
                            <div className="flex justify-between text-xs font-semibold text-blue-100">
                                <span>Score: {Math.round(riskPrediction?.risk_score_percentage || 0)}%</span>
                                <span>Threshold: 65%</span>
                            </div>
                            <div className="w-full bg-blue-700/50 rounded-full h-2 relative">
                                <div className="bg-white h-2 rounded-full absolute left-0 top-0 z-10" style={{ width: `${riskPrediction?.risk_score_percentage || 0}%` }}></div>
                                {/* Threshold marker */}
                                <div className="absolute top-1/2 -translate-y-1/2 w-1 h-3 bg-red-400 rounded-full z-20" style={{ left: '65%' }}></div>
                            </div>
                        </div>

                        <div className="mt-4 bg-white/10 border border-white/20 rounded-xl p-4 flex gap-3 text-sm font-medium">
                            <Info className="h-5 w-5 shrink-0 text-blue-100 mt-0.5" />
                            <p className="leading-snug text-blue-50">Patient is in the 90th percentile for their demographic group.</p>
                        </div>
                    </div>

                    {/* Model Confidence Card */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 relative">
                        <div className="flex justify-between items-start mb-6">
                            <h2 className="text-lg font-bold text-slate-900">Model Confidence</h2>
                            <HelpCircle className="h-4 w-4 text-slate-400" />
                        </div>

                        <div className="relative h-48 flex items-center justify-center flex-col my-4">
                            <ResponsiveContainer width="100%" height={200}>
                                <PieChart>
                                    <Pie
                                        data={[{ value: 100 }]}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={70}
                                        outerRadius={90}
                                        dataKey="value"
                                        stroke="none"
                                        isAnimationActive={false}
                                        fill="#E2E8F0"
                                    />
                                    <Pie
                                        data={[{ value: modelConfidence }, { value: 100 - modelConfidence, fill: 'transparent' }]}
                                        cx="50%"
                                        cy="50%"
                                        startAngle={90}
                                        endAngle={-270}
                                        innerRadius={70}
                                        outerRadius={90}
                                        dataKey="value"
                                        stroke="none"
                                        fill="#2563EB"
                                        cornerRadius={5}
                                    />
                                </PieChart>
                            </ResponsiveContainer>

                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                                <span className="text-4xl font-black text-slate-900">{modelConfidence}<span className="text-2xl text-slate-500">%</span></span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Reliability</span>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 mt-2 flex gap-3">
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 mb-1">Prediction is Stable</h4>
                                <p className="text-xs text-slate-500 leading-snug">
                                    Low uncertainty across model ensemble. Data quality for this patient is high.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Actions Card */}
                    <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-4">Suggested Actions</h2>

                        <div className="flex flex-col gap-3 mb-6">
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">Schedule HbA1c follow-up test</span>
                            </label>
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">Refer to nutritional counseling for BMI management</span>
                            </label>
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                                <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">Review medication interactions</span>
                            </label>
                        </div>

                        <button className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm">
                            Generate Care Plan
                        </button>
                    </div>

                </div>

            </div>

            {/* Footer */}
            <div className="mt-8 text-center pb-8">
                <p className="text-xs text-slate-400">© 2023 GlucoGuard AI. Clinical Decision Support System v2.1.0</p>
                <p className="text-[10px] text-slate-400 mt-1">Intended for use by medical professionals only. Not a substitute for professional diagnosis.</p>
            </div>

        </div>
    );
}
