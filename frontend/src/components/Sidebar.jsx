
import {
  LayoutDashboard,
  BrainCircuit,
  Network,
  Clock3,
  FileText,
  Settings,
  ShieldCheck,
  Plus,
  Sparkles,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Memories", icon: BrainCircuit },
  { label: "Knowledge Graph", icon: Network },
  { label: "Timeline", icon: Clock3 },
  { label: "Documents", icon: FileText },
];

function Sidebar({
  activePage,
  setActivePage,
  onLogout,
}) {
  const { user, isSuperAdmin } = useAuth();

  const userIdentity =
    user?.name ||
    user?.username ||
    user?.email ||
    "User";

  // Show only the first word of the user's identity
  const displayName = userIdentity.split(/[\s@]/)[0];

  const avatarLetter = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out of LifeGraph?"
    );

    if (confirmed && onLogout) {
      onLogout();
    }
  };

  return (
    <aside className="sidebar">

      {/* BRAND */}
      <div className="brand">
        <img
          src="/lifegraph-logo.png"
          alt="LifeGraph - Memory Intelligence"
          className="brand-image"
        />
      </div>

      {/* WORKSPACE LABEL */}
      <div className="workspace-label">
        WORKSPACE
      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-nav">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              className={`nav-item ${
                activePage === item.label ? "active" : ""
              }`}
              key={item.label}
              type="button"
              onClick={() => setActivePage(item.label)}
            >
              <Icon size={19} strokeWidth={1.8} />

              <span>{item.label}</span>

              {activePage === item.label && (
                <span className="nav-active-indicator" />
              )}
            </button>
          );
        })}
              {isSuperAdmin && (
          <button
            className={`nav-item ${
              activePage === "Admin Dashboard" ? "active" : ""
            }`}
            type="button"
            onClick={() => setActivePage("Admin Dashboard")}
          >
            <ShieldCheck size={19} strokeWidth={1.8} />

            <span>Admin Dashboard</span>

            {activePage === "Admin Dashboard" && (
              <span className="nav-active-indicator" />
            )}
          </button>
        )}
      </nav>

      {/* CREATE MEMORY */}
      <button
        className="sidebar-create"
        type="button"
        onClick={() => setActivePage("Memories")}
      >
        <Plus size={18} strokeWidth={2.2} />

        <span>Create Memory</span>

        <Sparkles
          size={15}
          className="create-sparkle"
        />
      </button>

      {/* SIDEBAR BOTTOM */}
      <div className="sidebar-bottom">

        {/* PRIVACY CARD */}
        <div className="privacy-card">
          <ShieldCheck
            size={20}
            strokeWidth={1.8}
          />

          <div>
            <strong>Private by design</strong>
            <span>Your data stays local.</span>
          </div>
        </div>

        {/* SETTINGS */}
        <button
          className={`nav-item settings-item ${
            activePage === "Settings" ? "active" : ""
          }`}
          type="button"
          onClick={() => setActivePage("Settings")}
        >
          <Settings
            size={19}
            strokeWidth={1.8}
          />

          <span>Settings</span>
        </button>

        {/* USER PROFILE */}
        <div className="profile">

          <div className="profile-avatar">
            {avatarLetter}
          </div>

          <div className="profile-info">
            <strong title={userIdentity}>
              {displayName}
            </strong>

            <span>
              {isSuperAdmin ? "Super Administrator" : "Personal account"}
            </span>
          </div>

          <div className="profile-status" />
        </div>

        {/* LOGOUT BUTTON */}
        <button
          className="sidebar-logout"
          type="button"
          onClick={handleLogout}
        >
          <LogOut size={18} strokeWidth={1.8} />
          <span>Logout</span>
                </button>

        {/* DEVELOPER CREDIT */}
        <div className="sidebar-developer-credit">
          <span className="developer-credit-label">
            LIFEGRAPH
          </span>

          <p>
            Built with <span className="developer-heart">♥</span> by
          </p>

          <strong>Ankan Pal</strong>
        </div>

      </div>
    </aside>
  );
}

export default Sidebar;
