
import { useState } from "react";

import {
    Routes,
    Route,
    Navigate,
    useNavigate,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

import Dashboard from "./pages/Dashboard";
import Memories from "./pages/Memories";
import Documents from "./pages/Documents";
import KnowledgeGraph from "./pages/KnowledgeGraph";
import Settings from "./pages/Settings";
import AdminDashboard from "./pages/AdminDashboard";

import Login from "./pages/Login";
import Register from "./pages/Register";

import { useAuth } from "./context/AuthContext";

import "./App.css";

// ==========================================
// LOADING SCREEN
// ==========================================

function LoadingScreen() {
    return (
        <div className="app-loading">
            <h2>LIFEGRAPH</h2>
            <p>Preparing your private workspace...</p>
        </div>
    );
}

// ==========================================
// PROTECTED ROUTE
// ==========================================

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <LoadingScreen />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

// ==========================================
// PUBLIC ROUTE
// ==========================================

function PublicRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <LoadingScreen />;
    }

    if (user) {
        return <Navigate to="/" replace />;
    }

    return children;
}

// ==========================================
// MAIN WORKSPACE
// ==========================================

function Workspace() {
    const [activePage, setActivePage] = useState("Overview");

    const { user, logout, isSuperAdmin } = useAuth();

    const navigate = useNavigate();

    // LOGOUT

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    // GLOBAL MEMORY SEARCH

    const handleGlobalSearch = (query) => {
        if (!query || !query.trim()) return;

        setActivePage("Memories");

        navigate("/", {
            state: {
                globalMemorySearch: query.trim()
            }
        });
    };

    // PAGE NAVIGATION

    const renderPage = () => {
        switch (activePage) {
            case "Memories":
                return <Memories />;

            case "Documents":
                return <Documents />;

            case "Knowledge Graph":
                return <KnowledgeGraph />;

            case "Settings":
                return <Settings />;

            case "Admin Dashboard":
                if (!isSuperAdmin) {
                    return (
                        <Dashboard
                            onOpenDocuments={() => setActivePage("Documents")}
                        />
                    );
                }

                return <AdminDashboard />;

            case "Overview":
            default:
                return (
                    <Dashboard
                        onOpenDocuments={() => setActivePage("Documents")}
                    />
                );
        }
    };

    return (
        <div className="app-container">

            {/* SIDEBAR */}

            <Sidebar
                activePage={activePage}
                setActivePage={setActivePage}
                user={user}
                onLogout={handleLogout}
            />

            {/* MAIN AREA */}

            <div className="main-area">

                {/* TOPBAR */}

                <Topbar
                    activePage={activePage}
                    setActivePage={setActivePage}
                    onGlobalSearch={handleGlobalSearch}
                />

                {/* PAGE CONTENT */}

                <div className="page-content">
                    {renderPage()}
                </div>

            </div>

        </div>
    );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
    return (
        <Routes>

            {/* LOGIN */}

            <Route
                path="/login"
                element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                }
            />

            {/* REGISTER */}

            <Route
                path="/register"
                element={
                    <PublicRoute>
                        <Register />
                    </PublicRoute>
                }
            />

            {/* PROTECTED WORKSPACE */}

            <Route
                path="/*"
                element={
                    <ProtectedRoute>
                        <Workspace />
                    </ProtectedRoute>
                }
            />

        </Routes>
    );
}

export default App;
