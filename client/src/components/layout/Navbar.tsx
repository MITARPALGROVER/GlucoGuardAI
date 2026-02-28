import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    Bell,
    Search,
    Activity,
    UserCircle
} from "lucide-react";
import { cn } from "../../utils/cn";

const NAV_LINKS = [
    { name: 'Dashboard', path: '/' },
    { name: 'Patients', path: '/patients' },
    { name: 'Reports', path: '/reports' },
];

export function Navbar() {
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("glucomap_token");
        navigate("/auth");
    };

    return (
        <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
            <div className="flex items-center gap-8">
                {/* Logo area */}
                <Link to="/" className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                        <Activity size={20} strokeWidth={2.5} />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-slate-900">
                        GlucoGuard AI
                    </span>
                </Link>

                {/* Navigation */}
                <nav className="hidden h-full md:flex items-center gap-1 ml-4">
                    {NAV_LINKS.map((link) => {
                        const isActive = location.pathname === link.path;
                        return (
                            <Link
                                key={link.name}
                                to={link.path}
                                className={cn(
                                    "relative flex h-16 items-center px-4 text-sm transition-colors",
                                    isActive
                                        ? "font-bold text-primary"
                                        : "font-medium text-slate-500 hover:text-slate-900"
                                )}
                            >
                                {link.name}
                                {isActive && (
                                    <div className="absolute bottom-0 left-0 h-0.5 w-full bg-primary" />
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            <div className="flex items-center gap-4">
                {/* Search Bar */}
                <div className="relative hidden w-64 lg:block">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Search className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                        type="text"
                        className="block w-full rounded-full border-0 bg-slate-100 py-1.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary sm:leading-6 transition-all"
                        placeholder="Search patients..."
                    />
                </div>

                {/* Notifications */}
                <button className="relative rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-500 transition-colors">
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-danger"></span>
                    <Bell className="h-5 w-5" />
                </button>

                {/* Profile */}
                <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
                    <button
                        onClick={handleLogout}
                        className="rounded-lg border border-slate-200 bg-blue-50 px-4 py-1.5 text-sm font-semibold text-primary hover:bg-blue-100 transition-colors mr-2"
                    >
                        Logout
                    </button>
                    <button className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-orange-800 font-bold hover:bg-orange-200 transition-colors overflow-hidden">
                        <UserCircle className="h-full w-full opacity-60 text-orange-700" />
                    </button>
                </div>
            </div>
        </header>
    );
}
