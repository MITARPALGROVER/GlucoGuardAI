import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../utils/api";
import {
    RotateCcw,
    Save,
    TrendingDown,
    Dumbbell,
    Syringe,
    Activity,
    ArrowRight
} from "lucide-react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

export function Simulator() {
    const { id } = useParams();
    const [patientInfo, setPatientInfo] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    // 7-factor risk formula (same as PatientRisk.tsx)
    const computeFullRisk = (data: {
        hba1c: number; bloodGlucose: number; bmi: number;
        hypertension: number; heartDisease: number;
        smokingHistory: string; age: number;
    }) => {
        const hba1cPts = Math.min(30, (data.hba1c / 10.0) * 30);
        const glucosePts = Math.min(25, (data.bloodGlucose / 300.0) * 25);
        const bmiPts = data.bmi >= 30 ? 12 : data.bmi >= 25 ? 6 : 0;
        const htnPts = data.hypertension ? 10 : 0;
        const hdPts = data.heartDisease ? 10 : 0;
        const smokePts = data.smokingHistory?.toLowerCase() === 'current' ? 8
            : data.smokingHistory?.toLowerCase() === 'former' ? 4 : 0;
        const agePts = data.age >= 65 ? 5 : data.age >= 45 ? 3 : data.age >= 35 ? 1 : 0;
        return Math.min(100, Math.round((hba1cPts + glucosePts + bmiPts + htnPts + hdPts + smokePts + agePts) * 10) / 10);
    };

    const [baseline, setBaseline] = useState({
        bmi: 28.5, glucose: 140, hba1c: 6.2, systolicBP: 135,
        hypertension: 0, heartDisease: 0, smokingHistory: 'never', age: 40
    });

    const [params, setParams] = useState({
        bmi: 28.5, glucose: 140, hba1c: 6.2, systolicBP: 135
    });

    useEffect(() => {
        const fetchPatient = async () => {
            if (!id) return;
            try {
                const pRes = await api.get(`/patients/${id}`);
                const pData = pRes.data;
                setPatientInfo(pData);

                // Get real lab values
                let hba1c = 6.2, glucose = 140, bmi = 28.5;
                try {
                    const labRes = await api.get(`/patients/${id}/labs/latest`);
                    hba1c = labRes.data.hba1c_level ?? hba1c;
                    glucose = labRes.data.blood_glucose_level ?? glucose;
                    bmi = labRes.data.bmi ?? bmi;
                } catch (_) { /* no labs - use defaults */ }

                const systolicBP = pData.hypertension ? 145 : 120;

                const loaded = {
                    bmi, glucose, hba1c, systolicBP,
                    hypertension: pData.hypertension ?? 0,
                    heartDisease: pData.heart_disease ?? 0,
                    smokingHistory: (pData.smoking_history || 'never').toLowerCase(),
                    age: pData.age ?? 40
                };
                setBaseline(loaded);
                setParams({ bmi, glucose, hba1c, systolicBP });
            } catch (err) {
                console.error('Error fetching patient for simulator', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchPatient();
    }, [id]);

    const handleParamChange = (key: keyof typeof params, value: number) => {
        setParams(prev => ({ ...prev, [key]: value }));
    };

    const resetDefaults = () => {
        setParams({ bmi: baseline.bmi, glucose: baseline.glucose, hba1c: baseline.hba1c, systolicBP: baseline.systolicBP });
    };

    const applyScenario = (updates: Partial<typeof params>) => {
        setParams(prev => ({ ...prev, ...updates }));
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center p-24 h-full">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                <p className="text-slate-500 font-medium">Loading Patient Simulator...</p>
            </div>
        );
    }

    // Compute both scores locally — no API call needed
    const originalRisk = computeFullRisk({
        hba1c: baseline.hba1c, bloodGlucose: baseline.glucose, bmi: baseline.bmi,
        hypertension: baseline.hypertension, heartDisease: baseline.heartDisease,
        smokingHistory: baseline.smokingHistory, age: baseline.age
    });

    const simulatedRisk = computeFullRisk({
        hba1c: params.hba1c, bloodGlucose: params.glucose, bmi: params.bmi,
        hypertension: params.systolicBP > 130 ? 1 : 0,
        heartDisease: baseline.heartDisease,
        smokingHistory: baseline.smokingHistory,
        age: baseline.age
    });

    // Scale 5-year baseline/projected curves for visualization
    // Year-by-year risk accumulates — risk grows non-linearly over time
    const chartData = [1, 2, 3, 4, 5].map(year => ({
        year: `Yr ${year}`,
        baseline: Math.min(100, Math.round(originalRisk * (year / 5) * 1.1)),
        projected: Math.min(100, Math.round(simulatedRisk * (year / 5) * 1.1))
    }));

    const currentReduction = Math.round(originalRisk - simulatedRisk);
    const isImprovement = currentReduction > 0;

    return (
        <div className="flex flex-col gap-6 font-sans">

            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
                        <span className="hover:text-primary cursor-pointer transition-colors">Patients</span>
                        <span className="text-slate-300">›</span>
                        <span className="hover:text-primary cursor-pointer transition-colors">List</span>
                        <span className="text-slate-300">›</span>
                        <span className="font-semibold text-primary">Risk Simulation</span>
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 mb-1 tracking-tight">Risk Simulation: {patientInfo?.full_name || patientInfo?.name || id}</h1>
                    <p className="text-sm text-slate-600 max-w-2xl">
                        Adjust clinical parameters below to visualize potential risk reduction outcomes and generate counterfactual scenarios.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={resetDefaults}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors"
                    >
                        <RotateCcw className="h-4 w-4" /> Reset Defaults
                    </button>
                    <button className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors">
                        <Save className="h-4 w-4" /> Save Scenario
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">

                {/* Left Column: Sliders */}
                <div className="lg:col-span-5 rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col gap-8">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-slate-900">Clinical Parameters</h2>
                        <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold tracking-wide">Live Update</span>
                    </div>

                    <div className="flex flex-col gap-8">
                        {/* BMI Slider */}
                        <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-end">
                                <label className="text-sm font-bold text-slate-800">BMI (kg/m²)</label>
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-slate-500 font-medium">Baseline: {baseline.bmi.toFixed(1)}</span>
                                    <div className="bg-blue-50 text-primary font-black text-xl px-2 py-0.5 rounded mt-1">
                                        {params.bmi.toFixed(1)}
                                    </div>
                                </div>
                            </div>
                            <div className="relative pt-1">
                                <input
                                    type="range"
                                    min="15"
                                    max="40"
                                    step="0.5"
                                    value={params.bmi}
                                    onChange={(e) => handleParamChange('bmi', parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
                                />
                                <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-2 px-1">
                                    <span>15</span>
                                    <span>Normal</span>
                                    <span>Overweight</span>
                                    <span>Obese</span>
                                    <span>40</span>
                                </div>
                            </div>
                        </div>

                        {/* Blood Glucose Slider */}
                        <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-end">
                                <label className="text-sm font-bold text-slate-800">Blood Glucose (mg/dL)</label>
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-slate-500 font-medium">Baseline: {Math.round(baseline.glucose)}</span>
                                    <div className="bg-blue-50 text-primary font-black text-xl px-2 py-0.5 rounded mt-1">
                                        {Math.round(params.glucose)}
                                    </div>
                                </div>
                            </div>
                            <div className="relative pt-1">
                                <input
                                    type="range"
                                    min="70"
                                    max="300"
                                    step="5"
                                    value={params.glucose}
                                    onChange={(e) => handleParamChange('glucose', parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
                                />
                                <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-2 px-1">
                                    <span>70</span>
                                    <span>Normal</span>
                                    <span>Prediabetic</span>
                                    <span>High</span>
                                    <span>300</span>
                                </div>
                            </div>
                        </div>

                        {/* HbA1c Slider */}
                        <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-end">
                                <label className="text-sm font-bold text-slate-800">HbA1c (%)</label>
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-slate-500 font-medium">Baseline: {baseline.hba1c.toFixed(1)}</span>
                                    <div className="bg-blue-50 text-primary font-black text-xl px-2 py-0.5 rounded mt-1">
                                        {params.hba1c.toFixed(1)}
                                    </div>
                                </div>
                            </div>
                            <div className="relative pt-1">
                                <input
                                    type="range"
                                    min="4.0"
                                    max="14.0"
                                    step="0.1"
                                    value={params.hba1c}
                                    onChange={(e) => handleParamChange('hba1c', parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
                                />
                                <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-2 px-1">
                                    <span>4.0</span>
                                    <span>5.7</span>
                                    <span>6.5</span>
                                    <span>14.0</span>
                                </div>
                            </div>
                        </div>

                        {/* Systolic BP Slider */}
                        <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-end">
                                <label className="text-sm font-bold text-slate-800">Systolic BP (mmHg)</label>
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-slate-500 font-medium">Baseline: {Math.round(baseline.systolicBP)}</span>
                                    <div className="bg-blue-50 text-primary font-black text-xl px-2 py-0.5 rounded mt-1">
                                        {Math.round(params.systolicBP)}
                                    </div>
                                </div>
                            </div>
                            <div className="relative pt-1">
                                <input
                                    type="range"
                                    min="90"
                                    max="200"
                                    step="1"
                                    value={params.systolicBP}
                                    onChange={(e) => handleParamChange('systolicBP', parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
                                />
                                <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-2 px-1">
                                    <span>90</span>
                                    <span>120</span>
                                    <span>140</span>
                                    <span>200</span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Right Column: Chart */}
                <div className="lg:col-span-7 rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-slate-900">Projected 5-Year Risk</h2>
                        <p className="text-sm text-slate-500">Based on adjusted parameters vs baseline</p>
                    </div>

                    <div className="flex-1 min-h-[300px] w-full mt-2">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={chartData}
                                margin={{ top: 20, right: 0, left: -20, bottom: 0 }}
                                barGap={8}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis
                                    dataKey="year"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94A3B8', fontSize: 12 }}
                                    tickFormatter={(value) => `${value}%`}
                                />
                                <Tooltip
                                    cursor={{ fill: '#F1F5F9' }}
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Legend
                                    verticalAlign="top"
                                    align="right"
                                    iconType="circle"
                                    wrapperStyle={{ top: -40, right: 0, fontSize: '12px', fontWeight: 600, color: '#475569' }}
                                />
                                <Bar dataKey="baseline" name="Baseline" fill="#CBD5E1" radius={[4, 4, 0, 0]} barSize={16} />
                                <Bar dataKey="projected" name="Projected" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={16} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Summary Box */}
                    {(() => {
                        const isNoChange = currentReduction === 0;
                        const bgCls = isImprovement ? 'bg-emerald-50/50 border-emerald-100' : isNoChange ? 'bg-slate-50 border-slate-200' : 'bg-red-50/50 border-red-100';
                        const iconCls = isImprovement ? 'bg-emerald-100 text-emerald-600' : isNoChange ? 'bg-slate-100 text-slate-500' : 'bg-red-100 text-red-600';
                        const label = isImprovement ? 'Projected Improvement 🎉' : isNoChange ? 'No Change Yet — Move the Sliders' : 'Risk Projected to Increase ⚠️';
                        const desc = isImprovement
                            ? `Adjusting these parameters reduces 5-year risk by ${currentReduction} pts (${originalRisk}% → ${simulatedRisk}%).`
                            : isNoChange
                                ? `Baseline risk: ${originalRisk}%. Drag any slider left to see projected improvements.`
                                : `These parameters increase 5-year risk by ${Math.abs(currentReduction)} pts (${originalRisk}% → ${simulatedRisk}%).`;
                        return (
                            <div className={`mt-6 rounded-xl border p-4 flex items-center justify-between ${bgCls}`}>
                                <div className="flex items-center gap-4">
                                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${iconCls}`}>
                                        <TrendingDown className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 mb-0.5">{label}</h4>
                                        <p className="text-xs text-slate-600">{desc}</p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-4">
                                    <div className="text-2xl font-black text-slate-900">{simulatedRisk}%</div>
                                    <div className="text-xs text-slate-500">Projected Risk</div>
                                </div>
                            </div>
                        );
                    })()}
                </div>

            </div>

            {/* Bottom Row: AI Suggestions */}
            <div className="mt-4">
                <h2 className="text-xl font-bold text-slate-900 mb-4">Counterfactual Analysis (AI Suggestions)</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {(() => {
                        // Scenario 1: Reduce BMI to healthy range (24.9) or by 2 if already there
                        const targetBmi = baseline.bmi > 24.9 ? Math.max(18.5, parseFloat((baseline.bmi - 3).toFixed(1))) : Math.max(18.5, baseline.bmi - 1);
                        const bmiScenarioRisk = computeFullRisk({
                            hba1c: baseline.hba1c, bloodGlucose: baseline.glucose, bmi: targetBmi,
                            hypertension: baseline.hypertension, heartDisease: baseline.heartDisease,
                            smokingHistory: baseline.smokingHistory, age: baseline.age
                        });
                        const bmiReduction = Math.round(originalRisk - bmiScenarioRisk);

                        // Scenario 2: Drop HbA1c to 5.7 (pre-diabetic lower threshold)
                        const targetHba1c = Math.min(5.7, baseline.hba1c - 0.5);
                        const hba1cScenarioRisk = computeFullRisk({
                            hba1c: targetHba1c, bloodGlucose: baseline.glucose, bmi: baseline.bmi,
                            hypertension: baseline.hypertension, heartDisease: baseline.heartDisease,
                            smokingHistory: baseline.smokingHistory, age: baseline.age
                        });
                        const hba1cReduction = Math.round(originalRisk - hba1cScenarioRisk);

                        // Scenario 3: Activity increase — reduces glucose by 20% and BP to 120
                        const targetGlucose = Math.max(70, Math.round(baseline.glucose * 0.8));
                        const targetBP = Math.min(baseline.systolicBP, 120);
                        const activityScenarioRisk = computeFullRisk({
                            hba1c: baseline.hba1c, bloodGlucose: targetGlucose, bmi: baseline.bmi,
                            hypertension: targetBP > 130 ? 1 : 0, heartDisease: baseline.heartDisease,
                            smokingHistory: baseline.smokingHistory, age: baseline.age
                        });
                        const activityReduction = Math.round(originalRisk - activityScenarioRisk);

                        const scenarios = [
                            {
                                icon: <Dumbbell className="h-5 w-5" />,
                                iconBg: 'bg-purple-100 text-purple-600',
                                reduction: bmiReduction,
                                title: `What if BMI drops to ${targetBmi.toFixed(1)}?`,
                                desc: baseline.bmi >= 30
                                    ? `Reducing BMI from ${baseline.bmi.toFixed(1)} to ${targetBmi.toFixed(1)} (losing ~${Math.round((baseline.bmi - targetBmi) * 2.5)}kg) significantly improves insulin sensitivity.`
                                    : `Maintaining a healthy BMI reduces long-term metabolic risk.`,
                                apply: { bmi: targetBmi }
                            },
                            {
                                icon: <Syringe className="h-5 w-5" />,
                                iconBg: 'bg-orange-100 text-orange-600',
                                reduction: hba1cReduction,
                                title: `What if HbA1c drops to ${targetHba1c.toFixed(1)}%?`,
                                desc: baseline.hba1c > 6.5
                                    ? `Bringing HbA1c from ${baseline.hba1c.toFixed(1)}% to ${targetHba1c.toFixed(1)}% through medication or lifestyle moves out of diabetic range.`
                                    : baseline.hba1c > 5.7
                                        ? `Reaching pre-diabetic lower threshold (5.7%) through diet and exercise.`
                                        : `HbA1c is already in a healthy range. Maintaining this is key.`,
                                apply: { hba1c: targetHba1c }
                            },
                            {
                                icon: <Activity className="h-5 w-5" />,
                                iconBg: 'bg-blue-100 text-blue-600',
                                reduction: activityReduction,
                                title: 'What if activity increases?',
                                desc: `150 min/week of moderate exercise could reduce blood glucose from ${baseline.glucose} to ~${targetGlucose} mg/dL and improve blood pressure.`,
                                apply: { glucose: targetGlucose, systolicBP: targetBP }
                            },
                        ];

                        return scenarios.map((s, i) => (
                            <div key={i} className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col items-start gap-4 transition-transform hover:-translate-y-1 duration-300">
                                <div className="w-full flex justify-between items-start">
                                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.iconBg}`}>
                                        {s.icon}
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-black ${s.reduction > 0 ? 'bg-emerald-50 text-emerald-700' : s.reduction === 0 ? 'bg-slate-100 text-slate-500' : 'bg-red-50 text-red-600'}`}>
                                        {s.reduction > 0 ? `-${s.reduction}` : s.reduction === 0 ? '±0' : `+${Math.abs(s.reduction)}`} pts risk
                                    </span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 mb-2">{s.title}</h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                                </div>
                                <button
                                    onClick={() => applyScenario(s.apply)}
                                    className="mt-auto pt-4 flex items-center gap-1.5 text-sm font-bold text-primary hover:text-blue-700 transition-colors"
                                >
                                    Apply this scenario <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        ));
                    })()}
                </div>
            </div>

        </div>
    );
}
