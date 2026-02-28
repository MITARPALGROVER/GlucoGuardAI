import { useState, useEffect } from "react";
import api from "../utils/api";
import { Link } from "react-router-dom";
import {
    Users,
    AlertTriangle,
    ActivitySquare,
    CalendarPlus,
    TrendingUp,
    TrendingDown,
    ArrowRight
} from "lucide-react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from "recharts";
import { cn } from "../utils/cn";

export function Dashboard() {
    const [patients, setPatients] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>(null);
    const [recentScreenings, setRecentScreenings] = useState<any[]>([]);
    const [urgentActions, setUrgentActions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [sumRes, recRes, urgRes, patRes] = await Promise.all([
                    api.get("/dashboard/summary"),
                    api.get("/dashboard/recent"),
                    api.get("/dashboard/urgent"),
                    api.get("/patients") // for charts
                ]);
                setSummary(sumRes.data);
                setRecentScreenings(recRes.data);
                setUrgentActions(urgRes.data);

                // For risk calculations we need assessments but for MVP we mock the distribution based on patients for now
                setPatients(patRes.data || []);
            } catch (err) {
                console.error("Error fetching dashboard data:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    // Derived Metrics for Charts (SQLite version)
    const riskDist = [
        { name: 'Low', value: patients.length > 0 ? patients.length - (summary?.high_risk_alerts || 0) - 2 : 0 },
        { name: 'Med', value: patients.length > 0 ? 2 : 0 },
        { name: 'High', value: summary?.high_risk_alerts || 0 },
    ];

    const cohortData = [
        { name: 'Healthy', value: patients.length ? patients.length - (summary?.high_risk_alerts || 0) : 0, color: '#E2E8F0' },
        { name: 'Type 2 Risk', value: summary?.high_risk_alerts || 0, color: '#2563EB' },
    ];

    const METRICS = summary ? [
        { title: "Total Patients", value: summary.total_patients.toLocaleString(), change: "+2", isPositive: true, icon: Users, color: "bg-blue-50 text-primary" },
        { title: "High Risk Alerts", value: summary.high_risk_alerts.toString(), change: "+1", isPositive: false, icon: AlertTriangle, color: "bg-red-50 text-danger" },
        { title: "Avg Risk Score", value: summary.avg_risk_score.toString(), change: "-0.5", isPositive: true, icon: ActivitySquare, color: "bg-amber-50 text-warning" },
        { title: "Screenings", value: summary.screenings.toString(), change: "On Track", isPositive: true, icon: CalendarPlus, color: "bg-emerald-50 text-success" },
    ] : [];

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center p-24 h-full">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
                <p className="text-slate-500 font-medium">Loading Dashboard Data...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <header>
                <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
                <p className="mt-1 text-sm text-slate-500 text-slate-500">Welcome back, Dr. Anderson</p>
            </header>

            {/* Top Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {METRICS.map((metric) => {
                    const Icon = metric.icon;
                    return (
                        <div key={metric.title} className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-slate-500">{metric.title}</span>
                                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", metric.color)}>
                                    <Icon className="h-5 w-5" />
                                </div>
                            </div>
                            <div>
                                <span className="text-3xl font-bold text-slate-900">{metric.value}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-auto">
                                <div className={cn(
                                    "flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
                                    metric.isPositive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                                )}>
                                    {metric.change.includes("%") && (
                                        metric.isPositive ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />
                                    )}
                                    {metric.change}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Main Content Areas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Area: Recent Screenings */}
                <div className="lg:col-span-2 rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 self-start">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900">Recent Patient Screenings</h2>
                        <Link to="/patients" className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-blue-700">
                            View All <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="text-xs text-slate-500 uppercase font-semibold border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4 font-semibold">Patient Name</th>
                                    <th className="py-3 px-4 font-semibold">Age/Gender</th>
                                    <th className="py-3 px-4 font-semibold">BMI</th>
                                    <th className="py-3 px-4 font-semibold">Last Visit</th>
                                    <th className="py-3 px-4 font-semibold">Risk Score</th>
                                    <th className="py-3 px-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentScreenings.slice(0, 4).map((patient) => {
                                    const score = patient.risk_score ?? patient.riskScore ?? 0;
                                    const patientId = patient.patient_id ?? patient.id;
                                    const initials = (patient.name || '?').split(' ').map((n: string) => n[0]).join('');
                                    return (
                                        <tr key={patientId} className="hover:bg-slate-50 transition-colors">
                                            <td className="py-4 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-xs">
                                                        {initials}
                                                    </div>
                                                    <span className="font-semibold text-slate-900">{patient.name}</span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-slate-600">{patient.age} / {patient.gender}</td>
                                            <td className="py-4 px-4 font-medium text-slate-700">{patient.bmi?.toFixed(1) || '--'}</td>
                                            <td className="py-4 px-4 text-slate-600">
                                                <span>{patient.last_visit || patient.lastVisit || 'N/A'}</span>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className={cn(
                                                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                                                    score >= 75 && "bg-red-50 text-red-700",
                                                    score >= 40 && score < 75 && "bg-amber-50 text-amber-700",
                                                    score < 40 && "bg-emerald-50 text-emerald-700"
                                                )}>
                                                    <div className={cn(
                                                        "h-1.5 w-1.5 rounded-full",
                                                        score >= 75 && "bg-red-500",
                                                        score >= 40 && score < 75 && "bg-amber-500",
                                                        score < 40 && "bg-emerald-500"
                                                    )} />
                                                    {patient.risk_category || patient.status} ({Math.round(score)}%)
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-center">
                                                <Link to={`/patients/${patientId}/risk`} className="text-slate-400 hover:text-primary rounded-full p-1 transition-colors">
                                                    <ArrowRight className="h-5 w-5 mx-auto" />
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* See All button below table */}
                    {recentScreenings.length > 4 && (
                        <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center">
                            <Link
                                to="/patients"
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-primary transition-all"
                            >
                                See All Patients
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    )}
                </div>

                {/* Right Area: Urgent Actions */}
                <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col self-start">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900">Urgent Actions</h2>
                        <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-full">
                            {urgentActions.length} NEW
                        </span>
                    </div>

                    <div className="flex flex-col gap-3">
                        {urgentActions.length === 0 && (
                            <div className="text-sm text-slate-500 p-4 text-center border border-dashed rounded-xl">No critical risk patients found.</div>
                        )}
                        {urgentActions.slice(0, 3).map((action: any, idx) => {
                            const score = action.risk_score ?? action.riskScore ?? 0;
                            const patientId = action.patient_id ?? action.id;
                            const initials = (action.name || '?').split(' ').map((n: string) => n[0]).join('');
                            return (
                                <div key={patientId} className={cn(
                                    "rounded-xl border p-3.5 flex flex-col gap-2",
                                    idx === 0 ? "border-red-100 bg-red-50/30" : "border-slate-100 bg-white"
                                )}>
                                    <div className="flex gap-3 items-center">
                                        <div className="h-9 w-9 shrink-0 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">
                                            {initials}
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className="font-semibold text-slate-900 text-sm truncate">{action.name}</span>
                                            <span className="font-bold text-danger text-xs">Risk Score: {Math.round(score)}%</span>
                                        </div>
                                    </div>
                                    {idx === 0 ? (
                                        <div className="grid grid-cols-2 gap-2">
                                            <button className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                                Dismiss
                                            </button>
                                            <Link to={`/patients/${patientId}/risk`} className="text-center rounded-lg bg-danger py-1.5 text-xs font-semibold text-white hover:bg-red-600">
                                                Review
                                            </Link>
                                        </div>
                                    ) : (
                                        <Link to={`/patients/${patientId}/risk`} className="text-center w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                                            Review File
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* See all high-risk link */}
                    {urgentActions.length > 3 && (
                        <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center">
                            <Link
                                to="/patients"
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 border border-red-100 text-xs font-semibold text-red-700 hover:bg-red-100 transition-all"
                            >
                                +{urgentActions.length - 3} more high-risk patients
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    )}
                </div>

            </div>

            {/* Bottom Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Risk Distribution Chart */}
                <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col">
                    <h3 className="text-base font-bold text-slate-900 mb-6">Risk Distribution</h3>
                    <div className="flex-1 min-h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={riskDist}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                                <YAxis hide />
                                <Tooltip
                                    cursor={{ fill: '#f8fafc' }}
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                    {riskDist.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={
                                            entry.name === 'Low' ? '#22C55E' :
                                                entry.name === 'Med' ? '#F59E0B' : '#EF4444'
                                        } fillOpacity={0.8} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Cohort Analysis Chart */}
                <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 p-6 flex flex-col">
                    <h3 className="text-base font-bold text-slate-900 mb-6">Cohort Analysis</h3>
                    <div className="flex-1 relative flex items-center justify-center min-h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={cohortData}
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {cohortData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-2xl font-bold text-slate-900">{summary?.total_patients || 0}</span>
                            <span className="text-xs text-slate-500">Analyzed</span>
                        </div>
                    </div>
                    <div className="flex justify-center gap-4 mt-2">
                        {cohortData.map(d => (
                            <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                                {d.name}
                            </div>
                        ))}
                    </div>
                </div>



            </div>
        </div>
    );
}
