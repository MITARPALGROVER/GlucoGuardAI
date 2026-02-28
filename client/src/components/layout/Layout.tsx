import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function Layout() {
    return (
        <div className="min-h-screen bg-background flex flex-col font-sans">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <main className="flex-1 overflow-y-auto w-full p-6 md:p-8 flex flex-col">
                    <div className="mx-auto max-w-7xl w-full flex-1">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
