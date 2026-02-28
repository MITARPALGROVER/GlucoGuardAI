import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { Dashboard } from "./pages/Dashboard";
import { PatientRisk } from "./pages/PatientRisk";
import { Simulator } from "./pages/Simulator";
import { Reports } from "./pages/Reports";
import { Patients } from "./pages/Patients";

import { Auth } from "./pages/Auth";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const isAuthenticated = localStorage.getItem("glucomap_token") !== null;
    if (!isAuthenticated) {
        return <Navigate to="/auth" replace />;
    }
    return <>{children}</>;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route element={
                    <ProtectedRoute>
                        <Layout />
                    </ProtectedRoute>
                }>
                    <Route path="/" element={<Dashboard />} />
                    {/* Mock placeholders for other routes */}
                    <Route path="/patients" element={<Patients />} />
                    <Route path="/patients/:id/risk" element={<PatientRisk />} />
                    <Route path="/patients/:id/simulator" element={<Simulator />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/alerts" element={<div className="p-8">Alerts Coming Soon</div>} />

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
