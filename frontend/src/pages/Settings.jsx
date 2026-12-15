
import { useEffect, useState } from "react";
import {
    UserRound,
    Palette,
    ShieldCheck,
    Database,
    BrainCircuit,
    Bell,
    Info,
    Sun,
    Moon,
    Download,
    RefreshCw,
    Check,
    Lock,
    Monitor,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Settings.css";

const settingsSections = [
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
    { id: "data", label: "Data Management", icon: Database },
    { id: "memory", label: "Memory Preferences", icon: BrainCircuit },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "about", label: "About LifeGraph", icon: Info },
];

function Settings() {
    const { user } = useAuth();

    const [activeSection, setActiveSection] = useState("profile");
    const [theme, setTheme] = useState(
    () => localStorage.getItem("lifegraph-theme") || "dark"
);
    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("lifegraph-theme", theme);
    }, [theme]);
    const [autoTopics, setAutoTopics] = useState(true);
    const [notifications, setNotifications] = useState(false);
    const [message, setMessage] = useState("");

    const displayName =
        user?.name || user?.username || "LifeGraph User";

    const email = user?.email || "Not available";

    const showMessage = (text) => {
        setMessage(text);
        window.setTimeout(() => setMessage(""), 3000);
    };

    const exportSettings = () => {
        const data = {
            application: "LifeGraph",
            exportedAt: new Date().toISOString(),
            preferences: {
                theme,
                autoTopics,
                notifications,
            },
        };

        const blob = new Blob(
            [JSON.stringify(data, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "lifegraph-settings.json";
        link.click();

        URL.revokeObjectURL(url);
        showMessage("Settings file exported successfully.");
    };

    const renderSection = () => {
        switch (activeSection) {
            case "profile":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">ACCOUNT</span>
                            <h2>Profile Settings</h2>
                            <p>View your LifeGraph account information.</p>
                        </div>

                        <div className="settings-profile-card">
                            <div className="settings-avatar">
                                {displayName.charAt(0).toUpperCase()}
                            </div>

                            <div>
                                <h3>{displayName}</h3>
                                <p>Personal account</p>
                            </div>
                        </div>

                        <div className="settings-fields">
                            <div className="settings-field">
                                <label>Display Name</label>
                                <div className="settings-readonly">
                                    {displayName}
                                </div>
                            </div>

                            <div className="settings-field">
                                <label>Email Address</label>
                                <div className="settings-readonly">
                                    {email}
                                </div>
                            </div>

                            <div className="settings-field">
                                <label>Account Type</label>
                                <div className="settings-readonly">
                                    Personal Account
                                </div>
                            </div>
                        </div>

                        <p className="settings-info-note">
                            Your account information is currently read-only.
                        </p>
                    </>
                );

            case "appearance":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">PERSONALIZATION</span>
                            <h2>Appearance</h2>
                            <p>Choose your preferred workspace appearance.</p>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Moon size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Dark Theme</h3>
                                <p>Keep the workspace in its default dark appearance.</p>
                            </div>
                            <button
                                className={`settings-choice ${theme === "dark" ? "selected" : ""}`}
                                onClick={() => setTheme("dark")}
                                type="button"
                            >
                                {theme === "dark" && <Check size={15} />}
                                Dark
                            </button>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Sun size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Light Theme</h3>
                                <p>Select a light appearance preference.</p>
                            </div>
                            <button
                                className={`settings-choice ${theme === "light" ? "selected" : ""}`}
                                onClick={() => setTheme("light")}
                                type="button"
                            >
                                {theme === "light" && <Check size={15} />}
                                Light
                            </button>
                        </div>

                        <div className="settings-info-note">
                            Your appearance preference is saved on this browser and applied across the workspace.
                        </div>
                    </>
                );

            case "privacy":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">PROTECTION</span>
                            <h2>Privacy & Security</h2>
                            <p>Information about your account and data protection.</p>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Lock size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Account Authentication</h3>
                                <p>LifeGraph uses authenticated access to protect account data.</p>
                            </div>
                            <span className="settings-status">Enabled</span>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <ShieldCheck size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Private Workspace</h3>
                                <p>Your memories are associated with your account.</p>
                            </div>
                            <span className="settings-status">Active</span>
                        </div>

                        <div className="settings-info-note">
                            Security controls such as session management and
                            password changes can be added through backend APIs.
                        </div>
                    </>
                );

            case "data":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">YOUR INFORMATION</span>
                            <h2>Data Management</h2>
                            <p>Manage your LifeGraph settings export.</p>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Download size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Export Preferences</h3>
                                <p>Download your current application preferences as JSON.</p>
                            </div>
                            <button
                                className="settings-action-button"
                                onClick={exportSettings}
                                type="button"
                            >
                                Export
                            </button>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Database size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Memory Backup</h3>
                                <p>A complete memory backup feature is not connected yet.</p>
                            </div>
                            <span className="settings-status pending">Planned</span>
                        </div>
                    </>
                );

            case "memory":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">INTELLIGENCE</span>
                            <h2>Memory Preferences</h2>
                            <p>Customize how LifeGraph organizes your memories.</p>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <BrainCircuit size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Automatic Topic Detection</h3>
                                <p>Allow LifeGraph to identify concepts and topics in new memories.</p>
                            </div>
                            <button
                                className={`settings-toggle ${autoTopics ? "enabled" : ""}`}
                                type="button"
                                role="switch"
                                aria-checked={autoTopics}
                                onClick={() => setAutoTopics(!autoTopics)}
                            >
                                <span />
                            </button>
                        </div>

                        <div className="settings-info-note">
                            This preference currently changes the interface state.
                            It is not yet connected to backend memory processing.
                        </div>
                    </>
                );

            case "notifications":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">REMINDERS</span>
                            <h2>Notifications</h2>
                            <p>Manage your notification preference.</p>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Bell size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Memory Reminders</h3>
                                <p>Enable or disable the memory reminder preference.</p>
                            </div>
                            <button
                                className={`settings-toggle ${notifications ? "enabled" : ""}`}
                                type="button"
                                role="switch"
                                aria-checked={notifications}
                                onClick={() => setNotifications(!notifications)}
                            >
                                <span />
                            </button>
                        </div>

                        <div className="settings-info-note">
                            Notifications are a preference only; reminder delivery
                            has not been implemented yet.
                        </div>
                    </>
                );

            case "about":
                return (
                    <>
                        <div className="settings-section-heading">
                            <span className="settings-eyebrow">APPLICATION</span>
                            <h2>About LifeGraph</h2>
                            <p>Personal Digital Memory Reconstruction Engine.</p>
                        </div>

                        <div className="settings-about-card">
                            <img
                                src="/lifegraph-logo.png"
                                alt="LifeGraph"
                            />
                            <h3>LifeGraph</h3>
                            <p>Personal Digital Memory Reconstruction Engine</p>
                            <span>Version 1.0.0</span>
                        </div>

                        <div className="settings-option-card">
                            <div className="settings-option-icon">
                                <Monitor size={20} />
                            </div>
                            <div className="settings-option-content">
                                <h3>Technology</h3>
                                <p>React, FastAPI, SQLite and Knowledge Graph.</p>
                            </div>
                        </div>
                    </>
                );

            default:
                return null;
        }
    };

    return (
        <div className="settings-page">
            <div className="settings-header">
                <div>
                    <span className="settings-eyebrow">WORKSPACE CONFIGURATION</span>
                    <h1>Settings</h1>
                    <p>Manage your account, preferences and workspace.</p>
                </div>
            </div>

            {message && (
                <div className="settings-message">
                    <Check size={17} />
                    {message}
                </div>
            )}

            <div className="settings-layout">
                <aside className="settings-menu">
                    <span className="settings-menu-title">GENERAL</span>

                    {settingsSections.map((section) => {
                        const Icon = section.icon;

                        return (
                            <button
                                key={section.id}
                                type="button"
                                className={`settings-menu-item ${
                                    activeSection === section.id ? "active" : ""
                                }`}
                                onClick={() => setActiveSection(section.id)}
                            >
                                <Icon size={18} />
                                <span>{section.label}</span>
                            </button>
                        );
                    })}
                </aside>

                <section className="settings-content">
                    {renderSection()}

                    <div className="settings-footer">
                        <RefreshCw size={14} />
                        <span>LifeGraph Personal Workspace</span>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Settings;
