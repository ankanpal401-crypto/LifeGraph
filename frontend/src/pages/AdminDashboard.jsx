
import { useEffect, useState } from "react";
import {
  Users,
  LogIn,
  UserCheck,
  BrainCircuit,
  FileText,
  Network,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Clock,
  UserRound,
} from "lucide-react";

import API from "../services/api";

const statisticCards = [
  {
    key: "total_users",
    label: "Registered Users",
    icon: Users,
    description: "Total accounts created",
  },
  {
    key: "total_logins",
    label: "Total Login Events",
    icon: LogIn,
    description: "Successful login records",
  },
  {
    key: "unique_logged_in_users",
    label: "Active Login Users",
    icon: UserCheck,
    description: "Unique users who logged in",
  },
  {
    key: "total_memories",
    label: "Total Memories",
    icon: BrainCircuit,
    description: "Stored memory records",
  },
  {
    key: "total_documents",
    label: "Total Documents",
    icon: FileText,
    description: "Uploaded document records",
  },
  {
    key: "total_knowledge_nodes",
    label: "Knowledge Nodes",
    icon: Network,
    description: "Total graph nodes",
  },
  {
    key: "total_relationships",
    label: "Relationships",
    icon: GitBranch,
    description: "Total graph connections",
  },
];

function formatLoginTime(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Time unavailable";
  }

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function AdminDashboard() {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [loginActivity, setLoginActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");

  const loadStatistics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/api/admin/overview");

      setStatistics(response.data.statistics);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load administrator statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadLoginActivity = async () => {
    try {
      setActivityLoading(true);
      setActivityError("");

      const response = await API.get("/api/admin/login-activity");

      setLoginActivity(response.data.login_activity || []);
    } catch (err) {
      setActivityError(
        err.response?.data?.detail ||
          "Unable to load recent login activity."
      );
    } finally {
      setActivityLoading(false);
    }
  };

  const refreshDashboard = () => {
    loadStatistics();
    loadLoginActivity();
  };

  useEffect(() => {
    loadStatistics();
    loadLoginActivity();
  }, []);

  const isRefreshing = loading || activityLoading;

  return (
    <div className="admin-dashboard">

      {/* DASHBOARD HEADER */}
      <div className="admin-dashboard-header">
        <div>
          <div className="admin-eyebrow">
            <ShieldCheck size={16} />
            SUPER ADMINISTRATION
          </div>

          <h1>Admin Dashboard</h1>

          <p>
            Monitor LifeGraph platform activity and system statistics.
          </p>
        </div>

        <button
          className="admin-refresh-button"
          type="button"
          onClick={refreshDashboard}
          disabled={isRefreshing}
        >
          <RefreshCw
            size={16}
            className={isRefreshing ? "admin-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* STATISTICS ERROR */}
      {error && (
        <div className="admin-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* STATISTICS */}
      {loading && !statistics ? (
        <div className="admin-loading">
          Loading platform statistics...
        </div>
      ) : statistics ? (
        <>
          <div className="admin-status">
            <span className="admin-status-dot" />
            Platform statistics loaded
          </div>

          <div className="admin-statistics-grid">
            {statisticCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  className="admin-stat-card"
                  key={card.key}
                >
                  <div className="admin-stat-top">
                    <div className="admin-stat-icon">
                      <Icon size={21} />
                    </div>

                    <span className="admin-stat-label">
                      {card.label}
                    </span>
                  </div>

                  <h2>
                    {Number(
                      statistics[card.key] ?? 0
                    ).toLocaleString()}
                  </h2>

                  <p>{card.description}</p>
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {/* RECENT LOGIN ACTIVITY */}
      <section className="admin-login-section">

        <div className="admin-section-header">
          <div>
            <div className="admin-section-title">
              <Clock size={19} />
              <h2>Recent Login Activity</h2>
            </div>

            <p>
              See which users have successfully logged in to LifeGraph.
            </p>
          </div>

          <span className="admin-login-count">
            {loginActivity.length} Records
          </span>
        </div>

        {activityError && (
          <div className="admin-error">
            <AlertCircle size={18} />
            <span>{activityError}</span>
          </div>
        )}

        {activityLoading ? (
          <div className="admin-loading">
            Loading login activity...
          </div>
        ) : loginActivity.length > 0 ? (
          <div className="admin-login-table-wrapper">
            <table className="admin-login-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email Address</th>
                  <th>Login Date &amp; Time</th>
                  <th>Login ID</th>
                </tr>
              </thead>

              <tbody>
                {loginActivity.map((login) => (
                  <tr key={login.login_id}>
                    <td>
                      <div className="admin-login-user">
                        <div className="admin-login-avatar">
                          <UserRound size={17} />
                        </div>

                        <div>
                          <strong>{login.username}</strong>
                          <span>User ID: {login.user_id}</span>
                        </div>
                      </div>
                    </td>

                    <td className="admin-login-email">
                      {login.email}
                    </td>

                    <td className="admin-login-time">
                      {formatLoginTime(login.logged_in_at)}
                    </td>

                    <td>
                      <span className="admin-login-id">
                        #{login.login_id}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-login-empty">
            <div className="admin-empty-icon">
              <LogIn size={25} />
            </div>

            <h3>No login activity yet</h3>

            <p>
              Successful logins by other users will appear here.
            </p>
          </div>
        )}

        <div className="admin-login-footer">
          Showing the latest 50 successful logins by other users.
        </div>

      </section>

      {/* SECURITY NOTICE */}
      <div className="admin-security-note">
        <ShieldCheck size={20} />

        <div>
          <strong>Protected Administrator Area</strong>

          <p>
            Access is verified by the backend. Passwords, authentication
            tokens, and private user memory contents are never displayed.
          </p>
        </div>
      </div>

    </div>
  );
}

export default AdminDashboard;
