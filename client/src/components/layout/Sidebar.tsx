import { Link, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    AlertTriangle,
    LogOut
} from "lucide-react";
import { cn } from "../../utils/cn";

const SIDEBAR_LINKS = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Patients', path: '/patients', icon: Users },
    { name: 'Alerts', path: '/alerts', icon: AlertTriangle },
];

export function Sidebar() {
    const location = useLocation();

    return (
        <aside className="flex h-[calc(100vh-64px)] w-60 flex-col bg-sidebar-bg border-r border-slate-200 transition-all duration-300">
            <div className="flex flex-1 flex-col gap-1 px-3 py-6 overflow-y-auto">
                {SIDEBAR_LINKS.map((link) => {
                    const isActive = location.pathname === link.path;
                    const Icon = link.icon;

                    return (
                        <Link
                            key={link.name}
                            to={link.path}
                            className={cn(
                                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                                isActive
                                    ? "bg-blue-50 text-primary"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            )}
                        >
                            <Icon
                                className={cn(
                                    "h-5 w-5",
                                    isActive ? "text-primary" : "text-slate-400 group-hover:text-slate-600"
                                )}
                            />
                            {link.name}
                        </Link>
                    );
                })}
            </div>
            <div className="px-3 py-4 border-t border-slate-200">
                <button
                    className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-danger transition-all"
                >
                    <LogOut className="h-5 w-5 text-slate-400 group-hover:text-danger" />
                    Logout
                </button>
            </div>
        </aside>
    );
}
