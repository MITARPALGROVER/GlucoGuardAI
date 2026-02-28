import { useState } from "react";
import { Activity, Mail, Lock, AlertCircle, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            const endpoint = isLogin ? "/auth/login/json" : "/auth/signup";
            const response = await api.post(endpoint, {
                name: "Dr. Clinician", // Mock requirement for Auth MVP
                email,
                password
            });

            const token = response.data?.access_token;

            if (token) {
                localStorage.setItem("glucomap_token", token);
                navigate("/");
            } else if (!isLogin) {
                // If it's signup and no direct session returns, we switch to login
                setError("Account created! Please log in.");
                setIsLogin(true);
                setPassword("");
            } else {
                setError("Failed to retrieve access token.");
            }
        } catch (err: any) {
            console.error("Auth error:", err);
            const msg = err.response?.data?.detail || err.message || "An error occurred during authentication.";
            setError(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 font-sans p-4 relative overflow-hidden">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-100 rounded-full blur-[100px] opacity-60 translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-100 rounded-full blur-[100px] opacity-60 -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>

            <div className="w-full max-w-md bg-white/80 backdrop-blur-md shadow-2xl rounded-3xl border border-slate-100 p-8 relative z-10 flex flex-col items-center">
                {/* Logo */}
                <div className="flex items-center gap-2 mb-8">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-blue-500/30">
                        <Activity size={24} strokeWidth={2.5} />
                    </div>
                    <span className="text-2xl font-black tracking-tight text-slate-900">
                        GlucoGuard AI
                    </span>
                </div>

                <div className="w-full text-center mb-6">
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">
                        {isLogin ? "Welcome back" : "Create an account"}
                    </h2>
                    <p className="text-sm font-medium text-slate-500">
                        {isLogin
                            ? "Enter your credentials to access the clinical dashboard."
                            : "Sign up to start evaluating patient risk profiles."}
                    </p>
                </div>

                {error && (
                    <div className="w-full mb-6 flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4 text-red-600">
                        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                        <span className="text-sm font-semibold">{error}</span>
                    </div>
                )}

                <form className="w-full flex flex-col gap-5" onSubmit={handleSubmit}>
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Work Email</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <Mail className="h-5 w-5 text-slate-400" />
                            </div>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-11 pr-4 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                                placeholder="clinician@hospital.org"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-slate-400" />
                            </div>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-11 pr-4 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-1">
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                            <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">Remember me</span>
                        </label>
                        {isLogin && (
                            <a href="#" className="text-sm font-bold text-primary hover:text-blue-700 transition-colors">
                                Forgot password?
                            </a>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="mt-2 w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed group"
                    >
                        {isLoading ? (
                            <div className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
                        ) : (
                            <>
                                {isLogin ? "Sign In to Dashboard" : "Register Account"}
                                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-8 text-center text-sm font-medium text-slate-500">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                    <button
                        type="button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError(null);
                        }}
                        className="font-bold text-primary hover:text-blue-700 transition-colors"
                    >
                        {isLogin ? "Sign up here" : "Sign in here"}
                    </button>
                </div>
            </div>

            <div className="absolute bottom-6 text-xs font-semibold text-slate-400">
                Secure SSL Encrypted Connection
            </div>
        </div>
    );
}
