
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const statusOptions = ["Open", "Investigating", "Monitoring", "Resolved"];
const priorityOptions = ["Critical", "High", "Medium", "Low"];

const defaultProfile = {
  fullName: "Operations Team",
  email: "",
  jobTitle: "Operations",
  role: "Administrator"
};

function formatTime(dateString) {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  return date.toLocaleDateString();
}

function mapIncident(item) {
  return {
    ...item,
    time: formatTime(item.created_at)
  };
}

function priorityClass(priority) {
  return String(priority || "medium").toLowerCase();
}

function App() {
  const [incidents, setIncidents] = useState([]);
  const [page, setPage] = useState("Dashboard");
  const [selectedId, setSelectedId] = useState(null);
  const [selectedNotes, setSelectedNotes] = useState([]);
  const [selectedActivities, setSelectedActivities] = useState([]);
  const [dashboardActivities, setDashboardActivities] = useState([]);

  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [token, setToken] = useState(
  () => sessionStorage.getItem("incidentiq-token") || ""
);
const [loginEmail, setLoginEmail] = useState("");
const [loginPassword, setLoginPassword] = useState("");

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem("incidentiq-profile");
      return saved ? { ...defaultProfile, ...JSON.parse(saved) } : defaultProfile;
    } catch {
      return defaultProfile;
    }
  });
  const handleLogin = async (e) => {
  e.preventDefault();
  setApiError("");

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: loginEmail,
        password: loginPassword,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Login failed");
    }

    sessionStorage.setItem("incidentiq-token", data.access_token);
    setToken(data.access_token);
    setLoginPassword("");
  } catch (error) {
    setApiError(error.message);
  }
};
const handleLogout = () => {
  sessionStorage.removeItem("incidentiq-token");
  setToken("");
  setLoginEmail("");
  setLoginPassword("");
  setIncidents([]);
  setSelectedId(null);
  setPage("Dashboard");
  setApiError("");
};

  useEffect(() => {
    try {
      localStorage.setItem("incidentiq-profile", JSON.stringify(profile));
    } catch {
      console.error("Could not save profile in this browser.");
    }
  }, [profile]);

  const [investigation, setInvestigation] = useState(null);
  const [investigating, setInvestigating] = useState(false);
  const [investigationError, setInvestigationError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Infrastructure",
    priority: "High"
  });

  const active = incidents.filter((item) => item.status !== "Resolved").length;
  const critical = incidents.filter(
    (item) => item.priority === "Critical" && item.status !== "Resolved"
  ).length;
  const resolved = incidents.filter((item) => item.status === "Resolved").length;
  const selectedIncident = incidents.find((item) => item.id === selectedId);

  const profileInitials = (profile.fullName || "P")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "P";

  const categoryCounts = useMemo(() => {
    const counts = {};
    incidents.forEach((item) => {
      const category = item.category || "Other";
      counts[category] = (counts[category] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [incidents]);

  const priorityCounts = useMemo(
    () => priorityOptions.map((priority) => ({
      label: priority,
      count: incidents.filter((item) => item.priority === priority).length
    })),
    [incidents]
  );
async function loadIncidents() {
  try {
    const response = await fetch(`${API_URL}/incidents`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Could not load incidents. Check that the backend is running.");
    }

    const data = await response.json();
    const incidentList = Array.isArray(data)
      ? data.map(mapIncident)
      : [];

    setIncidents(incidentList);

    const activityResults = await Promise.all(
      incidentList.map(async (incident) => {
        try {
          const activityResponse = await fetch(
            `${API_URL}/incidents/${incident.id}/activities`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (!activityResponse.ok) return [];

          const activities = await activityResponse.json();

          return Array.isArray(activities)
            ? activities.map((activity) => ({
                ...activity,
                incidentTitle: incident.title,
              }))
            : [];
        } catch {
          return [];
        }
      })
    );

    const allActivities = activityResults
      .flat()
      .sort(
        (a, b) =>
          new Date(b.created_at) - new Date(a.created_at)
      );

    setDashboardActivities(allActivities.slice(0, 8));
    setApiError("");
  } catch (error) {
    setApiError(error.message || "Unable to connect to the IncidentIQ API.");
  } finally {
    setLoading(false);
  }
}

  async function loadIncidentDetails(incidentId) {
    try {
      const [notesResponse, activitiesResponse] = await Promise.all([
        fetch(`${API_URL}/incidents/${incidentId}/notes`, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
}),
fetch(`${API_URL}/incidents/${incidentId}/activities`, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
}),
      ]);

      if (notesResponse.ok) {
        const notesData = await notesResponse.json();
        setSelectedNotes(Array.isArray(notesData) ? notesData : []);
      } else {
        setSelectedNotes([]);
      }

      if (activitiesResponse.ok) {
        const activityData = await activitiesResponse.json();
        setSelectedActivities(Array.isArray(activityData) ? activityData : []);
      } else {
        setSelectedActivities([]);
      }
    } catch {
      setSelectedNotes([]);
      setSelectedActivities([]);
    }
  }

  useEffect(() => {
  if (token) {
    loadIncidents();
  } else {
    setLoading(false);
  }
}, [token]);
  function openIncident(incident) {
    setSelectedId(incident.id);
    setNote("");
    setInvestigation(null);
    setInvestigationError("");
    setPage("Details");
    loadIncidentDetails(incident.id);
  }

  async function submitIncident(event) {
    event.preventDefault();
    setSaving(true);
    setApiError("");

    try {
      const response = await fetch(`${API_URL}/incidents`, {
        method: "POST",
       headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
},
        body: JSON.stringify(form)
      });

      const data = await response.json();
      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map((item) => item.msg).join(", ")
          : data.detail;
        throw new Error(detail || "Could not create the incident.");
      }

      setForm({
        title: "",
        description: "",
        category: "Infrastructure",
        priority: "High"
      });
      await loadIncidents();
      setSelectedId(data.id);
      setPage("Details");
      await loadIncidentDetails(data.id);
    } catch (error) {
      setApiError(error.message || "Could not create the incident.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(newStatus) {
    if (!selectedIncident) return;

    setSaving(true);
    setApiError("");
    try {
      const response = await fetch(`${API_URL}/incidents/${selectedIncident.id}/status`, {
        method: "PATCH",
        headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
},
        body: JSON.stringify({ status: newStatus })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not update status.");

      await loadIncidents();
      await loadIncidentDetails(selectedIncident.id);
    } catch (error) {
      setApiError(error.message || "Could not update status.");
    } finally {
      setSaving(false);
    }
  }

  async function addNote(event) {
    event.preventDefault();
    if (!selectedIncident || !note.trim()) return;

    setSaving(true);
    setApiError("");
    try {
      const response = await fetch(`${API_URL}/incidents/${selectedIncident.id}/notes`, {
        method: "POST",
        headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
},
        body: JSON.stringify({ content: note.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not add note.");

      setNote("");
      await loadIncidentDetails(selectedIncident.id);
    } catch (error) {
      setApiError(error.message || "Could not add note.");
    } finally {
      setSaving(false);
    }
  }

  async function runInvestigation() {
    if (!selectedIncident) return;

    setInvestigating(true);
    setInvestigationError("");
    setInvestigation(null);
    try {
      const response = await fetch(`${API_URL}/incidents/${selectedIncident.id}/investigate`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Investigation could not be completed.");

      setInvestigation(data);
      await loadIncidentDetails(selectedIncident.id);
    } catch (error) {
      setInvestigationError(error.message || "Investigation could not be completed.");
    } finally {
      setInvestigating(false);
    }
  }

  function navigate(nextPage) {
    setApiError("");
    setPage(nextPage);
  }
const navItems = [
  ["Dashboard", "▦"],
  ["Incidents", "⚠"],
  ["Analytics", "▥"],
  ["Profile", "👤"],
  ["Settings", "⚙"]
];

  return (
      !token ? (
    <div className="login-container">
      <form onSubmit={handleLogin} className="login-form">
        <h1>IncidentIQ</h1>
        <h2>Welcome Back</h2>
        <p>Sign in to manage your incidents.</p>

        <input
          type="email"
          placeholder="Email address"
          value={loginEmail}
          onChange={(e) => setLoginEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={loginPassword}
          onChange={(e) => setLoginPassword(e.target.value)}
          required
        />

        {apiError && <p className="error-message">{apiError}</p>}

        <button type="submit">Sign In</button>
      </form>
    </div>
  ) : (

    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
         <div className="brand-mark">
  <span>IQ</span>
</div>
          <div>
            <strong>incidentIQ</strong>
            <small>INTELLIGENCE PLATFORM</small>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        {navItems.map(([item, symbol]) => (
          <button
            type="button"
            key={item}
            className={`nav-item ${page === item || (page === "Details" && item === "Incidents") ? "active" : ""}`}
            onClick={() => navigate(item)}
          >
            <span>{symbol}</span>
            {item}
            {item === "Incidents" && <span className="nav-count">{incidents.length}</span>}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            SYSTEM OPERATIONAL
          </div>
          <button type="button" className="nav-item" onClick={() => navigate("Profile")}>
            <span className="avatar">{profileInitials}</span>
            <span>{profile.fullName || "Your profile"}</span>
          </button>
        </div>

      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">WORKSPACE / </span>
            <strong>{page === "Details" ? "Incident details" : page}</strong>
          </div>
          <div className="topbar-user">
  <span>{profile.fullName || "Operations Team"}</span>
  <div className="avatar">{profileInitials}</div>
 <button
  type="button"
  className="logout-button"
  onClick={handleLogout}
  title="Logout"
>
  <span>↪</span>
  Logout
</button>
</div>
        </header>

        {apiError && (
          <div className="page-content">
            <div className="error-message">
              <span>{apiError}</span>
              <button type="button" onClick={() => setApiError("")}>×</button>
            </div>
          </div>
        )}

        {page === "Dashboard" && (
          <section className="page-content">
            <div className="eyebrow">OVERVIEW / OPERATIONS</div>
            <h1>Incident <span>overview.</span></h1>
            <p className="subtitle">Monitor reported incidents, track operational status, and review investigation activity.</p>

            <div className="stats-grid">
              <div className="stat-card">
                <span>TOTAL INCIDENTS</span>
                <strong>{incidents.length}</strong>
                <small>All recorded incidents</small>
              </div>
              <div className="stat-card">
                <span>ACTIVE INCIDENTS</span>
                <strong>{active}</strong>
                <small>Not yet resolved</small>
              </div>
              <div className="stat-card">
                <span>CRITICAL INCIDENTS</span>
                <strong>{critical}</strong>
                <small>Active critical priority</small>
              </div>
              <div className="stat-card">
                <span>RESOLVED</span>
                <strong>{resolved}</strong>
                <small>Marked as resolved</small>
              </div>

            </div>

            <div className="status-chart-card">
              <h2>Incidents by status</h2>
              <p>Current distribution of reported incidents.</p>

              {["Open", "Investigating", "Monitoring", "Resolved"].map((status) => {
                const count = incidents.filter(
                  (incident) => incident.status === status
                ).length;

                const percentage = incidents.length
                  ? Math.round((count / incidents.length) * 100)
                  : 0;

                return (
                  <div className="status-chart-row" key={status}>
                    <div className="status-chart-label">
                      <span>{status}</span>
                      <strong>{count}</strong>
                    </div>

                    <div className="status-chart-track">
                      <div
                        className={`status-chart-fill ${status.toLowerCase()}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <small>{percentage}%</small>
                  </div>
                );
              })}
            </div>


            <div className="priority-chart-card">
              <h2>Incidents by priority</h2>
              <p>Distribution of incidents across priority levels.</p>

              {["Critical", "High", "Medium", "Low"].map((priority) => {
                const count = incidents.filter(
                  (incident) => incident.priority === priority
                ).length;

                const percentage = incidents.length
                  ? Math.round((count / incidents.length) * 100)
                  : 0;

                return (
                  <div className="status-chart-row" key={priority}>
                    <div className="status-chart-label">
                      <span>{priority}</span>
                      <strong>{count}</strong>
                    </div>

                    <div className="status-chart-track">
                      <div
                        className={`priority-chart-fill ${priority.toLowerCase()}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <small>{percentage}%</small>
                  </div>
                );
              })}
            </div>
            <div className="activity-timeline-card">
              <h2>Recent activity</h2>
              <p>Latest updates across your incidents.</p>

              {dashboardActivities.length > 0 ? (
                <div className="activity-timeline">
                  {dashboardActivities.map((activity) => (
                    <div
                      className="activity-timeline-item"
                      key={`${activity.incident_id}-${activity.id}`}
                    >
                      <span className="activity-timeline-dot"></span>

                      <div className="activity-timeline-content">
                        <strong>{activity.action}</strong>
                        <small>
                          {activity.incidentTitle ||
                            `Incident #${activity.incident_id}`}
                        </small>
                        <small>{formatTime(activity.created_at)}</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No recent activity available.</p>
              )}
            </div>
            <div className="panel">
              <div className="panel-heading">
                <div>

                  <h2>Recent incidents</h2>
                  <p>Latest incidents recorded in the workspace.</p>
                </div>
                <button type="button" className="text-button" onClick={() => navigate("Incidents")}>View all →</button>
              </div>
              {loading ? (
                <div className="loading-state">Loading incidents…</div>
              ) : incidents.length === 0 ? (
                <div className="empty-state">No incidents have been reported yet.</div>
              ) : (
                <div className="incident-list">
                  {incidents.slice(0, 5).map((incident) => (
                    <button type="button" className="incident-row" key={incident.id} onClick={() => openIncident(incident)}>
                      <div>
                        <strong>{incident.title}</strong>
                        <small>INC-{incident.id} · {incident.category} · {formatTime(incident.created_at)}</small>
                      </div>
                      <span className={`priority ${priorityClass(incident.priority)}`}>{incident.priority}</span>
                      <span className="status-label">{incident.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
              <button type="button" className="primary-button" onClick={() => navigate("Report")}>+ Report an incident</button>
              <button type="button" className="text-button" onClick={loadIncidents}>Refresh data ↻</button>
            </div>
          </section>
        )}

        {page === "Report" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / INCIDENT INTAKE</div>
            <h1>Report an <span>incident.</span></h1>
            <p className="subtitle">Record the issue so the operations team can track and investigate it.</p>

            <form className="panel report-form" onSubmit={submitIncident}>
              <h2>Incident information</h2>
              <label htmlFor="incident-title">INCIDENT TITLE</label>
              <input id="incident-title" required minLength={3} maxLength={150} value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Customer portal unavailable" />

              <label htmlFor="incident-description">DESCRIPTION</label>
              <textarea id="incident-description" required minLength={10} maxLength={3000} rows={5}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Describe what happened, who is affected, and any error messages." />

              <label htmlFor="incident-category">CATEGORY</label>
              <select id="incident-category" value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {["Infrastructure", "Application", "Network", "Database", "Security", "Other"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>

              <label htmlFor="incident-priority">PRIORITY</label>
              <select id="incident-priority" value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                {priorityOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>

              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Submitting…" : "Submit incident"}
              </button>
            </form>
          </section>
        )}

        {page === "Incidents" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / INCIDENT REGISTER</div>
            <h1>All <span>incidents.</span></h1>
            <p className="subtitle">Browse incidents and open a record to review its details.</p>
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Incident register</h2>
                  <p>{incidents.length} incident(s) recorded</p>
                </div>
                <button type="button" className="primary-button" onClick={() => navigate("Report")}>+ New incident</button>
              </div>
              {loading ? <div className="loading-state">Loading incidents…</div> : incidents.length === 0 ? (
                <div className="empty-state">No incidents found. Report your first incident to get started.</div>
              ) : (
                <div className="incident-list">
                  {incidents.map((incident) => (
                    <button type="button" className="incident-row" key={incident.id} onClick={() => openIncident(incident)}>
                      <div>
                        <strong>{incident.title}</strong>
                        <small>INC-{incident.id} · {incident.category} · {formatTime(incident.created_at)}</small>
                      </div>
                      <span className={`priority ${priorityClass(incident.priority)}`}>{incident.priority}</span>
                      <span className="status-label">{incident.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {page === "Details" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / INCIDENT DETAILS</div>
            {selectedIncident ? (
              <>
                <h1>{selectedIncident.title}</h1>
                <p className="subtitle">Incident record INC-{selectedIncident.id} · Created {formatTime(selectedIncident.created_at)}</p>

                <div className="panel detail-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Incident information</h2>
                      <p>Review the report and manage its current status.</p>
                    </div>
                    <span className={`priority ${priorityClass(selectedIncident.priority)}`}>{selectedIncident.priority}</span>
                  </div>
                  <div className="detail-meta">
                    <span>Category: <strong>{selectedIncident.category}</strong></span>
                    <span>Status: <strong>{selectedIncident.status}</strong></span>
                    <span>Incident ID: <strong>#{selectedIncident.id}</strong></span>
                  </div>
                  <h2>Description</h2>
                  <p style={{ color: "#aab5d2", fontSize: 13, lineHeight: 1.8 }}>{selectedIncident.description}</p>

                  <label htmlFor="status-update">UPDATE STATUS</label>
                  <select id="status-update" className="status-select" value={selectedIncident.status}
                    disabled={saving} onChange={(event) => updateStatus(event.target.value)}>
                    {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>

                  <div style={{ marginTop: 25 }}>
                    <h2>Investigation assistant</h2>
                    <p style={{ color: "#8994b2", fontSize: 11, lineHeight: 1.7, marginBottom: 12 }}>
                      Generate preliminary rule-based suggestions from the incident description and priority.
                    </p>
                    <button type="button" className="primary-button" onClick={runInvestigation} disabled={investigating}>
                      {investigating ? "Analyzing…" : "Run investigation"}
                    </button>
                    {investigationError && <div className="error-message" style={{ marginTop: 15 }}>{investigationError}</div>}
                    {investigation && (
                      <div className="note-item" style={{ marginTop: 15 }}>
                        <strong>{investigation.engine || "IncidentIQ Investigation Engine"}</strong>
                        <p style={{ marginTop: 8 }}>Urgency: {investigation.urgency || "Not specified"}</p>
                        <p style={{ marginTop: 8 }}>{investigation.impact_assessment || ""}</p>
                        {Array.isArray(investigation.possible_root_causes) && (
                          <>
                            <strong style={{ display: "block", marginTop: 14 }}>Possible causes</strong>
                            <ul style={{ paddingLeft: 20, marginTop: 7, lineHeight: 1.7 }}>
                              {investigation.possible_root_causes.map((cause, index) => <li key={index}>{typeof cause === "string" ? cause : JSON.stringify(cause)}</li>)}
                            </ul>
                          </>
                        )}
                        {Array.isArray(investigation.investigation_steps) && (
                          <>
                            <strong style={{ display: "block", marginTop: 14 }}>Suggested investigation steps</strong>
                            <ul style={{ paddingLeft: 20, marginTop: 7, lineHeight: 1.7 }}>
                              {investigation.investigation_steps.map((step, index) => <li key={index}>{typeof step === "string" ? step : JSON.stringify(step)}</li>)}
                            </ul>
                          </>
                        )}
                        {investigation.disclaimer && <p style={{ marginTop: 14, color: "#8994b2", fontSize: 10 }}>{investigation.disclaimer}</p>}
                      </div>
                    )}
                  </div>
                </div>

                <div className="panel detail-panel">
                  <h2>Investigation notes</h2>
                  <form onSubmit={addNote}>
                    <textarea rows={3} value={note} maxLength={3000}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Add an investigation note…" />
                    <button type="submit" className="primary-button" disabled={saving || !note.trim()}>
                      {saving ? "Saving…" : "Add note"}
                    </button>
                  </form>
                  <div className="notes-list">
                    {selectedNotes.length ? selectedNotes.map((item) => (
                      <div className="note-item" key={item.id}>
                        <p>{item.content}</p>
                        <small>{formatTime(item.created_at)}</small>
                      </div>
                    )) : <div className="empty-state">No notes have been added yet.</div>}
                  </div>
                </div>

                <div className="panel detail-panel">
                  <h2>Activity history</h2>
                  {selectedActivities.length ? selectedActivities.map((item) => (
                    <div className="analytics-summary" key={item.id}>
                      <span>{item.action}</span>
                      <small>{formatTime(item.created_at)}</small>
                    </div>
                  )) : <div className="empty-state">No activity recorded yet.</div>}
                </div>
              </>
            ) : (
              <div className="panel">
                <div className="empty-state">Select an incident from the Incidents page to view its details.</div>
                <button type="button" className="primary-button" onClick={() => navigate("Incidents")}>Go to incidents</button>
              </div>
            )}
          </section>
        )}

        {page === "Analytics" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / PERFORMANCE</div>
            <h1>Incident <span>analytics.</span></h1>
            <p className="subtitle">A summary of incident volume, priority distribution, and resolution progress.</p>

            <div className="analytics-grid">
              <div className="analytics-card">
                <h2>Priority distribution</h2>
                <p className="analytics-muted">Incidents grouped by priority</p>
                {priorityCounts.map((item) => (
                  <div className="category-row" key={item.label}>
                    <div className="category-heading"><span>{item.label}</span><strong>{item.count}</strong></div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${incidents.length ? (item.count / incidents.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="analytics-card">
                <h2>Category breakdown</h2>
                <p className="analytics-muted">Incidents grouped by category</p>
                {categoryCounts.length ? categoryCounts.map(([category, count]) => (
                  <div className="category-row" key={category}>
                    <div className="category-heading"><span>{category}</span><strong>{count}</strong></div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${incidents.length ? (count / incidents.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                )) : <div className="empty-state">No category data yet.</div>}
              </div>

              <div className="analytics-card">
                <h2>Resolution progress</h2>
                <p className="analytics-muted">Share of incidents marked as resolved</p>
                <div className="resolution-number">{incidents.length ? Math.round((resolved / incidents.length) * 100) : 0}%</div>
                <p className="analytics-muted">{resolved} of {incidents.length} incidents resolved</p>
              </div>

              <div className="analytics-card">
                <h2>Current workload</h2>
                <p className="analytics-muted">Open operational workload</p>
                <div className="analytics-summary"><span>Active incidents</span><strong>{active}</strong></div>
                <div className="analytics-summary"><span>High + Critical priority</span><strong>{incidents.filter((item) => ["High", "Critical"].includes(item.priority) && item.status !== "Resolved").length}</strong></div>
                <div className="analytics-summary"><span>Resolved incidents</span><strong>{resolved}</strong></div>
              </div>
            </div>
          </section>
        )}

        {page === "Profile" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / ACCOUNT</div>
            <h1>Your <span>profile.</span></h1>
            <p className="subtitle">Manage the profile information displayed in your workspace.</p>

            <div className="panel detail-panel">
              <div className="profile-header" style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
                <div className="avatar" style={{ width: 58, height: 58, fontSize: 20 }}>{profileInitials}</div>
                <div>
                  <h2>{profile.fullName || "Your name"}</h2>
                  <p style={{ color: "#8994b2", fontSize: 12 }}>{profile.jobTitle || "Job title"} · {profile.role || "Role"}</p>
                </div>
              </div>
              <form className="report-form" onSubmit={(event) => { event.preventDefault(); navigate("Dashboard"); }}>
                <label htmlFor="profile-name">FULL NAME</label>
                <input id="profile-name" type="text" required maxLength={100} value={profile.fullName}
                  onChange={(event) => setProfile({ ...profile, fullName: event.target.value })}
                  placeholder="Enter your full name" />

                <label htmlFor="profile-email">EMAIL ADDRESS</label>
                <input id="profile-email" type="email" value={profile.email}
                  onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                  placeholder="name@example.com" />

                <label htmlFor="profile-job">JOB TITLE</label>
                <input id="profile-job" type="text" maxLength={100} value={profile.jobTitle}
                  onChange={(event) => setProfile({ ...profile, jobTitle: event.target.value })}
                  placeholder="Enter your job title" />

                <label htmlFor="profile-role">ROLE</label>
                <input id="profile-role" type="text" maxLength={100} value={profile.role}
                  onChange={(event) => setProfile({ ...profile, role: event.target.value })}
                  placeholder="Enter your role" />

                <button type="submit" className="primary-button">Save profile</button>
              </form>
              <p style={{ color: "#8994b2", fontSize: 10, lineHeight: 1.7, marginTop: 20 }}>
                Your profile is saved in this browser only. It is not a login account and is not synced to the backend.
              </p>
            </div>
          </section>
        )}

        {page === "Settings" && (
          <section className="page-content">
            <div className="eyebrow">WORKSPACE / CONFIGURATION</div>
            <h1>Workspace <span>settings.</span></h1>
            <p className="subtitle">Basic information about this local IncidentIQ development environment.</p>
            <div className="panel detail-panel">
              <h2>Application information</h2>
              <div className="analytics-summary"><span>Application</span><strong>IncidentIQ</strong></div>
              <div className="analytics-summary"><span>Frontend</span><strong>React + Vite</strong></div>
              <div className="analytics-summary"><span>Backend</span><strong>FastAPI</strong></div>
              <div className="analytics-summary"><span>Database</span><strong>Neon PostgreSQL</strong></div>
              <div className="analytics-summary"><span>API endpoint</span><strong>{API_URL}</strong></div>
              <div className="analytics-summary"><span>API health</span><strong>Check /health</strong></div>
              <p style={{ color: "#8994b2", fontSize: 11, lineHeight: 1.7, marginTop: 18 }}>
                IncidentIQ is deployed on Render with a FastAPI backend, Neon PostgreSQL database, and JWT-based authentication. Authentication, production deployment, and multi-user access have not been configured.
              </p>
              <button type="button" className="text-button" onClick={loadIncidents}>Refresh incident data ↻</button>
            </div>
          </section>
        )}
           </main>
    </div>
  )
);
}

export default App;
