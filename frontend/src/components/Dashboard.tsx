import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AxiosError } from "axios";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

interface ProfileResponse {
  message: string;
  user: { id: string; name: string; email: string };
  secret: {
    tip: string;
    serverTime: string;
    stats: {
      loginStreak: number;
      plan: string;
      widgets: string[];
    };
  };
}

interface ApiError {
  message?: string;
  code?: string;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      setLoading(true);
      setError(null);
      try {
        // The Bearer token is attached automatically by the axios interceptor.
        const { data } = await api.get<ProfileResponse>("/profile");
        if (active) {
          setProfile(data);
        }
      } catch (err) {
        const axiosError = err as AxiosError<ApiError>;
        if (!active) {
          return;
        }
        if (axiosError.response) {
          const { status, data } = axiosError.response;
          setError(`[${status}] ${data?.message ?? "Failed to load profile."}`);
          // Expired or invalid token -> force a clean logout.
          if (status === 401) {
            logout();
            navigate("/login", { replace: true });
          }
        } else if (axiosError.request) {
          setError("No response from server. Is the backend running?");
        } else {
          setError(axiosError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProfile();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">
            Signed in as <strong>{user?.name}</strong> ({user?.email})
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Log out
        </button>
      </header>

      {loading && <p>Loading secure data…</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {profile && (
        <section className="card">
          <h2>Protected payload</h2>
          <p className="muted">{profile.secret.tip}</p>
          <ul className="stats">
            <li>
              <span className="stat-label">Plan</span>
              <span className="stat-value">{profile.secret.stats.plan}</span>
            </li>
            <li>
              <span className="stat-label">Login streak</span>
              <span className="stat-value">{profile.secret.stats.loginStreak} days</span>
            </li>
            <li>
              <span className="stat-label">Server time</span>
              <span className="stat-value">{profile.secret.serverTime}</span>
            </li>
          </ul>
          <div className="widgets">
            {profile.secret.stats.widgets.map((widget) => (
              <span key={widget} className="badge">
                {widget}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
