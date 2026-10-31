import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useRequester } from "../context/RequesterContext";
import { fetchRequesterDashboard } from "../api";
import type { RequesterDashboardData, RequesterRecentTicket } from "../types";

interface RequesterDashboardProps {
  onCreateTicket: () => void;
  onViewMyTickets: (status?: string) => void;
  onSelectTicket: (ticketId: number) => void;
}

export const RequesterDashboard: React.FC<RequesterDashboardProps> = ({
  onCreateTicket,
  onViewMyTickets,
  onSelectTicket,
}) => {
  let user: any = null;
  try {
    user = useAuth().user;
  } catch {
    // fallback
  }

  let currentRequester: any = null;
  try {
    currentRequester = useRequester().currentRequester;
  } catch {
    // fallback
  }

  const [data, setData] = useState<RequesterDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchRequesterDashboard();
      setData(result);
      setLastRefreshed(new Date());
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const displayName = user?.fullName || currentRequester?.name || "Requester";

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "new":
        return <span className="zg-badge-new">New</span>;
      case "open":
        return <span className="zg-badge-open">Open</span>;
      case "in progress":
        return <span className="zg-badge-in-progress">In Progress</span>;
      case "waiting for requester":
        return <span className="zg-badge-waiting">Waiting</span>;
      case "resolved":
        return <span className="zg-badge-resolved">Resolved</span>;
      case "closed":
        return <span className="zg-badge-closed">Closed</span>;
      default:
        return <span className="badge bg-secondary">{status}</span>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority.toUpperCase()) {
      case "CRITICAL":
        return <span className="badge zg-badge-critical">CRITICAL</span>;
      case "HIGH":
        return <span className="badge zg-badge-high">HIGH</span>;
      case "MEDIUM":
        return <span className="badge zg-badge-medium">MEDIUM</span>;
      case "LOW":
        return <span className="badge zg-badge-low">LOW</span>;
      default:
        return <span className="badge bg-secondary">{priority}</span>;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="container-fluid py-2" data-testid="requester-dashboard">
      {/* Welcome Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: "var(--zg-text-primary, #1C2D24)" }}>
            Welcome, {displayName}!
          </h1>
          <p className="text-muted small mb-0">Here's the latest on your requests.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="text-muted small d-none d-sm-inline">
            Updated: {lastRefreshed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-zg-outline d-inline-flex align-items-center gap-1"
            data-testid="refresh-dashboard-button"
            onClick={loadData}
            disabled={loading}
          >
            <span>🔄</span>
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="alert alert-danger d-flex align-items-center mb-4" role="alert">
          <span className="me-2">⚠️</span>
          <div className="flex-grow-1">{error}</div>
          <button type="button" className="btn btn-sm btn-outline-danger ms-3" onClick={loadData}>
            Retry
          </button>
        </div>
      )}

      {/* 5 Metric Summary Cards Grid */}
      <div className="row g-3 mb-4">
        {/* Card 1: My Open Tickets */}
        <div className="col-12 col-sm-6 col-lg">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-open-tickets"
            style={{ cursor: "pointer", borderLeft: "4px solid #006B3C" }}
            onClick={() => onViewMyTickets("open")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onViewMyTickets("open")}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">My Open Tickets</span>
              <div className="fs-2 fw-bold" style={{ color: "#006B3C" }}>
                {data ? data.metrics.openTickets : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Active requests</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Card 2: In Progress */}
        <div className="col-12 col-sm-6 col-lg">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-in-progress"
            style={{ cursor: "pointer", borderLeft: "4px solid #0B7A46" }}
            onClick={() => onViewMyTickets("In Progress")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onViewMyTickets("In Progress")}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">In Progress</span>
              <div className="fs-2 fw-bold" style={{ color: "#0B7A46" }}>
                {data ? data.metrics.inProgress : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Being handled by IT</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Card 3: Waiting for Requester */}
        <div className="col-12 col-sm-6 col-lg">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-waiting"
            style={{ cursor: "pointer", borderLeft: "4px solid #E65100" }}
            onClick={() => onViewMyTickets("Waiting for Requester")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onViewMyTickets("Waiting for Requester")}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Waiting</span>
              <div className="fs-2 fw-bold" style={{ color: "#E65100" }}>
                {data ? data.metrics.waitingForRequester : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Needs your input</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Card 4: Recently Resolved */}
        <div className="col-12 col-sm-6 col-lg">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-resolved"
            style={{ cursor: "pointer", borderLeft: "4px solid #2E7D32" }}
            onClick={() => onViewMyTickets("Resolved")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onViewMyTickets("Resolved")}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Recently Resolved</span>
              <div className="fs-2 fw-bold" style={{ color: "#2E7D32" }}>
                {data ? data.metrics.recentlyResolved : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Ready for check</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Card 5: Closed */}
        <div className="col-12 col-sm-6 col-lg">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-closed"
            style={{ cursor: "pointer", borderLeft: "4px solid #6C757D" }}
            onClick={() => onViewMyTickets("Closed")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onViewMyTickets("Closed")}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Closed</span>
              <div className="fs-2 fw-bold text-secondary">
                {data ? data.metrics.closed : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Completed</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="row g-4">
        {/* Left Column: My Recent Tickets */}
        <div className="col-12 col-lg-8">
          <div className="zg-card shadow-sm p-4 h-100">
            <div className="d-flex align-items-center justify-content-between border-bottom pb-3 mb-3">
              <h2 className="h5 fw-bold text-dark mb-0">My Recent Tickets</h2>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0 fw-semibold"
                style={{ color: "#006B3C" }}
                onClick={() => onViewMyTickets()}
              >
                View all &rarr;
              </button>
            </div>

            {loading && !data && (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border text-success spinner-border-sm me-2" role="status" />
                Loading your recent tickets...
              </div>
            )}

            {data && data.recentTickets.length === 0 && (
              <div className="text-center py-5 text-muted bg-light rounded border" data-testid="empty-recent-tickets">
                <div className="fs-3 mb-2">📋</div>
                <div className="fw-semibold">No recent tickets logged.</div>
                <div className="small mt-1 mb-3">Have an IT request or issue? Submit one below.</div>
                <button
                  type="button"
                  className="btn btn-sm btn-zg-primary"
                  onClick={onCreateTicket}
                >
                  + Create Your First Ticket
                </button>
              </div>
            )}

            {data && data.recentTickets.length > 0 && (
              <>
                {/* Desktop View Table (>= 768px) */}
                <div className="table-responsive d-none d-md-block">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light small">
                      <tr>
                        <th scope="col">Ticket #</th>
                        <th scope="col">Summary</th>
                        <th scope="col">Status</th>
                        <th scope="col">Priority</th>
                        <th scope="col">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentTickets.map((t) => (
                        <tr
                          key={t.id}
                          className="cursor-pointer"
                          style={{ cursor: "pointer" }}
                          onClick={() => onSelectTicket(t.id)}
                          data-testid={`recent-ticket-row-${t.id}`}
                        >
                          <td className="fw-bold" style={{ color: "#006B3C" }}>
                            {t.ticketNumber}
                          </td>
                          <td className="text-truncate" style={{ maxWidth: 260 }}>
                            {t.summary}
                          </td>
                          <td>{getStatusBadge(t.currentStatus)}</td>
                          <td>{getPriorityBadge(t.requestedPriority)}</td>
                          <td className="small text-muted">{formatDate(t.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards (< 768px) */}
                <div className="d-md-none d-flex flex-column gap-2">
                  {data.recentTickets.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 border rounded bg-white shadow-sm cursor-pointer"
                      style={{ cursor: "pointer", minHeight: 44 }}
                      onClick={() => onSelectTicket(t.id)}
                      data-testid={`recent-ticket-card-${t.id}`}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold" style={{ color: "#006B3C" }}>
                          {t.ticketNumber}
                        </span>
                        {getStatusBadge(t.currentStatus)}
                      </div>
                      <div className="fw-medium text-dark small mb-2">{t.summary}</div>
                      <div className="d-flex justify-content-between align-items-center small text-muted">
                        <span>{getPriorityBadge(t.requestedPriority)}</span>
                        <span>{formatDate(t.updatedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Quick Actions & Help */}
        <div className="col-12 col-lg-4">
          <div className="zg-card shadow-sm p-4 mb-4">
            <h2 className="h6 fw-bold text-dark border-bottom pb-2 mb-3">Quick Actions</h2>
            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-zg-primary d-flex align-items-center justify-content-center gap-2"
                style={{ minHeight: 44 }}
                data-testid="dashboard-create-ticket-button"
                onClick={onCreateTicket}
              >
                <span>+</span>
                <span>Create New Ticket</span>
              </button>
              <button
                type="button"
                className="btn btn-zg-outline d-flex align-items-center justify-content-center gap-2"
                style={{ minHeight: 44 }}
                data-testid="dashboard-view-all-button"
                onClick={() => onViewMyTickets()}
              >
                <span>📋</span>
                <span>View My Tickets</span>
              </button>
            </div>
          </div>

          <div className="zg-card shadow-sm p-4 border" style={{ backgroundColor: "#EAF6EF" }}>
            <h3 className="h6 fw-bold mb-2" style={{ color: "#006B3C" }}>
              💡 Campus IT Helpdesk
            </h3>
            <p className="small text-muted mb-2">
              Need urgent assistance? Classroom emergencies or critical network outages can also be reported directly
              to the KMUTT IT operations desk.
            </p>
            <div className="small fw-semibold text-dark">
              <span>Operating Hours: 08:30 – 17:30 (Mon–Fri)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
