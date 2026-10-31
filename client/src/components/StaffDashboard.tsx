import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchStaffDashboard } from "../api";
import type { StaffDashboardData, StaffRecentTicket } from "../types";

interface StaffDashboardProps {
  onCreateTicket: () => void;
  onNavigateToQueue: (filters?: { ownerId?: string; status?: string; itPriority?: string }) => void;
  onSelectTicket: (ticketId: number) => void;
  onNavigateToUserAdmin?: () => void;
}

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  onCreateTicket,
  onNavigateToQueue,
  onSelectTicket,
  onNavigateToUserAdmin,
}) => {
  let user: any = null;
  try {
    user = useAuth().user;
  } catch {
    // fallback
  }

  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchStaffDashboard();
      setData(result);
      setLastRefreshed(new Date());
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load staff dashboard";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      case "cancelled":
        return <span className="zg-badge-cancelled">Cancelled</span>;
      case "reopened":
        return <span className="zg-badge-reopened">Reopened</span>;
      default:
        return <span className="badge bg-secondary">{status}</span>;
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority?.toUpperCase()) {
      case "CRITICAL":
        return <span className="badge zg-badge-critical">CRITICAL</span>;
      case "HIGH":
        return <span className="badge zg-badge-high">HIGH</span>;
      case "MEDIUM":
        return <span className="badge zg-badge-medium">MEDIUM</span>;
      case "LOW":
        return <span className="badge zg-badge-low">LOW</span>;
      default:
        return <span className="badge bg-secondary">{priority || "-"}</span>;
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
    <div className="container-fluid py-2" data-testid="staff-dashboard">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 pb-2 border-bottom gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: "var(--zg-text-primary, #1C2D24)" }}>
            Welcome back, {user?.fullName || "IT Staff"}!
          </h1>
          <p className="text-muted small mb-0">Here's what's happening with your queue today.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="text-muted small d-none d-sm-inline">
            Updated: {lastRefreshed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-zg-outline d-inline-flex align-items-center gap-1"
            data-testid="refresh-staff-dashboard-button"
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

      {/* Operational Metric Cards (4 cards) */}
      <div className="row g-3 mb-4">
        {/* Unassigned Tickets */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-unassigned"
            style={{ cursor: "pointer", borderLeft: "4px solid #E65100" }}
            onClick={() => onNavigateToQueue({ ownerId: "unassigned" })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onNavigateToQueue({ ownerId: "unassigned" })}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Unassigned Tickets</span>
              <div className="fs-2 fw-bold" style={{ color: "#E65100" }}>
                {data ? data.metrics.unassigned : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Needs owner</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* My Assigned */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-my-assigned"
            style={{ cursor: "pointer", borderLeft: "4px solid #006B3C" }}
            onClick={() => onNavigateToQueue({ ownerId: String(user?.id || "") })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onNavigateToQueue({ ownerId: String(user?.id || "") })}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">My Assigned</span>
              <div className="fs-2 fw-bold" style={{ color: "#006B3C" }}>
                {data ? data.metrics.myAssigned : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Coordinated by you</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Waiting for Requester */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-waiting-requester"
            style={{ cursor: "pointer", borderLeft: "4px solid #0277BD" }}
            onClick={() => onNavigateToQueue({ status: "Waiting for Requester" })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onNavigateToQueue({ status: "Waiting for Requester" })}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Waiting for Requester</span>
              <div className="fs-2 fw-bold" style={{ color: "#0277BD" }}>
                {data ? data.metrics.byStatus.WaitingForRequester : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Awaiting user input</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>

        {/* Critical Priority */}
        <div className="col-12 col-sm-6 col-lg-3">
          <div
            className="zg-card p-3 shadow-sm h-100 cursor-pointer d-flex flex-column justify-content-between"
            data-testid="metric-critical"
            style={{ cursor: "pointer", borderLeft: "4px solid #B71C1C" }}
            onClick={() => onNavigateToQueue({ itPriority: "CRITICAL" })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onNavigateToQueue({ itPriority: "CRITICAL" })}
          >
            <div>
              <span className="small text-muted text-uppercase fw-semibold">Critical Priority</span>
              <div className="fs-2 fw-bold" style={{ color: "#B71C1C" }}>
                {data ? data.metrics.byPriority.CRITICAL : "-"}
              </div>
            </div>
            <div className="small text-muted mt-2 d-flex align-items-center justify-content-between">
              <span>Immediate attention</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="row g-4">
        {/* Left Column: Recent Queue Activity (65%) */}
        <div className="col-12 col-lg-8">
          <div className="zg-card shadow-sm p-4 h-100">
            <div className="d-flex align-items-center justify-content-between border-bottom pb-3 mb-3">
              <h2 className="h5 fw-bold text-dark mb-0">Recent Queue Activity</h2>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0 fw-semibold"
                style={{ color: "#006B3C" }}
                onClick={() => onNavigateToQueue()}
              >
                View Full Queue &rarr;
              </button>
            </div>

            {loading && !data && (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border text-success spinner-border-sm me-2" role="status" />
                Loading queue activity...
              </div>
            )}

            {data && data.recentTickets.length === 0 && (
              <div className="text-center py-5 text-muted bg-light rounded border" data-testid="empty-queue-activity">
                <div className="fs-3 mb-2">🎉</div>
                <div className="fw-semibold">No recent queue tickets.</div>
                <div className="small mt-1">Queue is clear! Great job.</div>
              </div>
            )}

            {data && data.recentTickets.length > 0 && (
              <>
                {/* Desktop View Table */}
                <div className="table-responsive d-none d-md-block">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light small">
                      <tr>
                        <th scope="col">Ticket #</th>
                        <th scope="col">Summary</th>
                        <th scope="col">Status</th>
                        <th scope="col">IT Priority</th>
                        <th scope="col">Owner</th>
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
                          data-testid={`recent-queue-row-${t.id}`}
                        >
                          <td className="fw-bold" style={{ color: "#006B3C" }}>
                            {t.ticketNumber}
                          </td>
                          <td className="text-truncate" style={{ maxWidth: 220 }}>
                            {t.summary}
                          </td>
                          <td>{getStatusBadge(t.currentStatus)}</td>
                          <td>{getPriorityBadge(t.itPriority || t.requestedPriority)}</td>
                          <td className="small text-muted">{t.owner?.fullName || "Unassigned"}</td>
                          <td className="small text-muted">{formatDate(t.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="d-md-none d-flex flex-column gap-2">
                  {data.recentTickets.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 border rounded bg-white shadow-sm cursor-pointer"
                      style={{ cursor: "pointer", minHeight: 44 }}
                      onClick={() => onSelectTicket(t.id)}
                      data-testid={`recent-queue-card-${t.id}`}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold" style={{ color: "#006B3C" }}>
                          {t.ticketNumber}
                        </span>
                        {getStatusBadge(t.currentStatus)}
                      </div>
                      <div className="fw-medium text-dark small mb-2">{t.summary}</div>
                      <div className="d-flex justify-content-between align-items-center small text-muted">
                        <span>{getPriorityBadge(t.itPriority || t.requestedPriority)}</span>
                        <span>{t.owner?.fullName || "Unassigned"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Quick Actions & Administrator Metrics */}
        <div className="col-12 col-lg-4">
          <div className="zg-card shadow-sm p-4 mb-4">
            <h2 className="h6 fw-bold text-dark border-bottom pb-2 mb-3">Quick Actions</h2>
            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-zg-primary d-flex align-items-center justify-content-center gap-2"
                style={{ minHeight: 44 }}
                data-testid="staff-create-ticket-button"
                onClick={onCreateTicket}
              >
                <span>+</span>
                <span>Create New Ticket</span>
              </button>
              <button
                type="button"
                className="btn btn-zg-outline d-flex align-items-center justify-content-center gap-2"
                style={{ minHeight: 44 }}
                data-testid="staff-view-queue-button"
                onClick={() => onNavigateToQueue()}
              >
                <span>📋</span>
                <span>View Full Queue</span>
              </button>
            </div>
          </div>

          {/* Administrator System User Overview */}
          {data?.adminMetrics && (
            <div className="zg-card shadow-sm p-4 border" data-testid="admin-user-metrics-card">
              <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3">
                <h3 className="h6 fw-bold mb-0" style={{ color: "#006B3C" }}>
                  👥 System User Overview
                </h3>
                {onNavigateToUserAdmin && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-decoration-none p-0 fw-semibold"
                    style={{ color: "#006B3C" }}
                    onClick={onNavigateToUserAdmin}
                  >
                    Manage &rarr;
                  </button>
                )}
              </div>
              <div className="row g-2 text-center">
                <div className="col-4">
                  <div className="p-2 border rounded bg-light">
                    <div className="small text-muted">Total Users</div>
                    <div className="fs-5 fw-bold text-dark">{data.adminMetrics.totalUsers}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 border rounded bg-light">
                    <div className="small text-muted">Active Staff</div>
                    <div className="fs-5 fw-bold text-warning">{data.adminMetrics.activeStaff}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 border rounded bg-light">
                    <div className="small text-muted">Requesters</div>
                    <div className="fs-5 fw-bold text-success">{data.adminMetrics.activeRequesters}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
