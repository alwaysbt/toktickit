import React, { useState, useEffect, useCallback } from "react";
import { fetchStaffTickets } from "../api";
import type { Ticket, Priority } from "../types";

interface StaffTicketQueueProps {
  onSelectTicket: (ticketId: number) => void;
  initialFilters?: {
    ownerId?: string;
    status?: string;
    itPriority?: string;
  };
}

export const StaffTicketQueue: React.FC<StaffTicketQueueProps> = ({ onSelectTicket, initialFilters }) => {
  // Query parameters
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>(initialFilters?.status || "");
  const [selectedItPriority, setSelectedItPriority] = useState<string>(initialFilters?.itPriority || "");
  const [selectedReqPriority, setSelectedReqPriority] = useState<string>("");
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>(initialFilters?.ownerId || "");
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Data & loading states
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [totalTickets, setTotalTickets] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStaffTickets({
        search: searchTerm.trim() || undefined,
        status: selectedStatus || undefined,
        itPriority: selectedItPriority || undefined,
        requestedPriority: selectedReqPriority || undefined,
        ownerId: selectedOwnerId || undefined,
        sortBy,
        sortOrder,
        page: currentPage,
        pageSize,
      });

      setTickets(res.items);
      setTotalTickets(res.total);
      setTotalPages(res.totalPages);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load staff ticket queue";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [
    searchTerm,
    selectedStatus,
    selectedItPriority,
    selectedReqPriority,
    selectedOwnerId,
    sortBy,
    sortOrder,
    currentPage,
  ]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleClearFilters = () => {
    setSearchTerm("");
    setSelectedStatus("");
    setSelectedItPriority("");
    setSelectedReqPriority("");
    setSelectedOwnerId("");
    setCurrentPage(1);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const hasActiveFilters =
    Boolean(searchTerm) ||
    Boolean(selectedStatus) ||
    Boolean(selectedItPriority) ||
    Boolean(selectedReqPriority) ||
    Boolean(selectedOwnerId);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "-";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getPriorityBadge = (priority?: Priority | string) => {
    if (!priority) return <span className="badge bg-secondary">-</span>;
    switch (priority.toUpperCase()) {
      case "LOW":
        return (
          <span
            className="badge px-2 py-1 fw-semibold"
            style={{ backgroundColor: "#E8F5E9", color: "#2E7D32" }}
          >
            Low
          </span>
        );
      case "MEDIUM":
        return (
          <span
            className="badge px-2 py-1 fw-semibold"
            style={{ backgroundColor: "#FFF3E0", color: "#E65100" }}
          >
            Medium
          </span>
        );
      case "HIGH":
        return (
          <span
            className="badge px-2 py-1 fw-semibold"
            style={{ backgroundColor: "#FFEBEE", color: "#C62828" }}
          >
            High
          </span>
        );
      case "CRITICAL":
        return (
          <span
            className="badge px-2 py-1 fw-semibold text-white"
            style={{ backgroundColor: "#B71C1C" }}
          >
            Critical
          </span>
        );
      default:
        return <span className="badge bg-secondary">{priority}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    let bg = "#ECEFF1";
    let color = "#546E7A";

    if (s === "new") {
      bg = "#E1F5FE";
      color = "#0277BD";
    } else if (s === "open") {
      bg = "#E3F2FD";
      color = "#1565C0";
    } else if (s === "in progress") {
      bg = "#FFF3E0";
      color = "#E65100";
    } else if (s === "waiting for requester") {
      bg = "#EDE7F6";
      color = "#5E35B1";
    } else if (s === "resolved") {
      bg = "#E8F5E9";
      color = "#2E7D32";
    } else if (s === "closed") {
      bg = "#ECEFF1";
      color = "#546E7A";
    } else if (s === "cancelled") {
      bg = "#FFEBEE";
      color = "#C62828";
    } else if (s === "reopened") {
      bg = "#FCE4EC";
      color = "#AD1457";
    }

    return (
      <span
        className="badge px-2 py-1 fw-semibold"
        style={{ backgroundColor: bg, color, border: `1px solid ${bg}` }}
      >
        {status}
      </span>
    );
  };

  const startItem = totalTickets === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalTickets);

  return (
    <div className="container-fluid px-0" style={{ maxWidth: 1280 }}>
      {/* Queue Header & Title */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold" style={{ color: "#1C2D24" }}>
            IT Staff Ticket Queue
          </h1>
          <p className="text-muted mb-0 small">
            Shared operational ticket triage, priority adjustments, and incident ownership.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={handleClearFilters}
              style={{ borderRadius: "6px" }}
            >
              Clear Filters
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            onClick={() => loadQueue()}
            disabled={loading}
            style={{ borderRadius: "6px" }}
          >
            {loading ? "Refreshing..." : "Refresh Queue"}
          </button>
        </div>
      </div>

      {/* Filter Toolbar Card */}
      <div
        className="card p-3 mb-4 shadow-sm border-0"
        style={{ backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #DDE5E0" }}
      >
        <div className="row g-2 align-items-center">
          {/* Live Search */}
          <div className="col-12 col-lg-4">
            <div className="input-group">
              <span className="input-group-text bg-white text-muted border-end-0" style={{ borderColor: "#DDE5E0" }}>
                🔍
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                style={{ borderColor: "#DDE5E0" }}
                placeholder="Search by ticket number or summary..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search tickets"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select form-select-sm"
              style={{ borderColor: "#DDE5E0" }}
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by Status"
            >
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Waiting for Requester">Waiting for Requester</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
              <option value="Reopened">Reopened</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* IT Priority Filter */}
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select form-select-sm"
              style={{ borderColor: "#DDE5E0" }}
              value={selectedItPriority}
              onChange={(e) => {
                setSelectedItPriority(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by IT Priority"
            >
              <option value="">All IT Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          {/* Requested Priority Filter */}
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select form-select-sm"
              style={{ borderColor: "#DDE5E0" }}
              value={selectedReqPriority}
              onChange={(e) => {
                setSelectedReqPriority(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by Requested Priority"
            >
              <option value="">All Req Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          {/* Owner Filter */}
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select form-select-sm"
              style={{ borderColor: "#DDE5E0" }}
              value={selectedOwnerId}
              onChange={(e) => {
                setSelectedOwnerId(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by Owner"
            >
              <option value="">All Owners</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="alert alert-danger py-2 px-3 small mb-4 d-flex align-items-center justify-content-between">
          <div>
            <strong>Error: </strong>
            {error}
          </div>
          <button type="button" className="btn btn-sm btn-outline-danger py-0" onClick={() => loadQueue()}>
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-success mb-2" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <div className="text-muted small">Loading ticket queue...</div>
        </div>
      )}

      {/* Empty States */}
      {!loading && !error && tickets.length === 0 && (
        <div
          className="card p-5 text-center my-3 shadow-sm border-0"
          style={{ backgroundColor: "#FFFFFF", borderRadius: "8px" }}
        >
          <div className="fs-1 mb-2">📋</div>
          {hasActiveFilters ? (
            <>
              <h4 className="fw-bold mb-2" style={{ color: "#1C2D24" }}>
                No tickets match your filters
              </h4>
              <p className="text-muted mb-3 small">
                Try modifying your search query or reset the filter dropdowns.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-success px-3"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </button>
              </div>
            </>
          ) : (
            <>
              <h4 className="fw-bold mb-2" style={{ color: "#1C2D24" }}>
                No tickets in queue
              </h4>
              <p className="text-muted mb-0 small">There are currently no active tickets in the system.</p>
            </>
          )}
        </div>
      )}

      {/* Queue Content */}
      {!loading && !error && tickets.length > 0 && (
        <>
          {/* Summary Count Bar */}
          <div className="d-flex justify-content-between align-items-center mb-2 px-1">
            <span className="small text-muted">
              Showing <strong>{startItem}</strong> to <strong>{endItem}</strong> of <strong>{totalTickets}</strong> tickets
            </span>
          </div>

          {/* Desktop Table View (>= 768px) */}
          <div
            className="d-none d-md-block card shadow-sm border-0 mb-4 overflow-hidden"
            style={{ borderRadius: "8px", border: "1px solid #DDE5E0" }}
          >
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0" style={{ fontSize: "0.875rem" }}>
                <thead style={{ backgroundColor: "#F5F7F6", color: "#1C2D24" }}>
                  <tr>
                    <th
                      style={{ cursor: "pointer", width: "140px" }}
                      onClick={() => handleSort("ticketNumber")}
                      title="Sort by Ticket Number"
                    >
                      Ticket No {sortBy === "ticketNumber" && (sortOrder === "asc" ? "▲" : "▼")}
                    </th>
                    <th
                      style={{ cursor: "pointer", width: "160px" }}
                      onClick={() => handleSort("createdAt")}
                      title="Sort by Created Date"
                    >
                      Created Date {sortBy === "createdAt" && (sortOrder === "asc" ? "▲" : "▼")}
                    </th>
                    <th>Summary</th>
                    <th style={{ width: "130px" }}>Category</th>
                    <th style={{ width: "100px" }}>Req Priority</th>
                    <th
                      style={{ cursor: "pointer", width: "100px" }}
                      onClick={() => handleSort("itPriority")}
                      title="Sort by IT Priority"
                    >
                      IT Priority {sortBy === "itPriority" && (sortOrder === "asc" ? "▲" : "▼")}
                    </th>
                    <th
                      style={{ cursor: "pointer", width: "130px" }}
                      onClick={() => handleSort("currentStatus")}
                      title="Sort by Status"
                    >
                      Status {sortBy === "currentStatus" && (sortOrder === "asc" ? "▲" : "▼")}
                    </th>
                    <th style={{ width: "140px" }}>Owner</th>
                    <th style={{ width: "80px", textAlign: "center" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => {
                    const categoryName = typeof t.category === "string" ? t.category : t.category?.name || "-";
                    return (
                      <tr
                        key={t.id}
                        style={{ cursor: "pointer" }}
                        onClick={() => onSelectTicket(t.id)}
                      >
                        <td className="fw-semibold text-nowrap" style={{ color: "#006B3C" }}>
                          {t.ticketNumber}
                        </td>
                        <td className="text-muted text-nowrap">{formatDate(t.createdAt)}</td>
                        <td>
                          <div className="fw-medium text-dark text-truncate" style={{ maxWidth: "340px" }}>
                            {t.summary}
                          </div>
                          {t.requester && (
                            <div className="text-muted small" style={{ fontSize: "0.75rem" }}>
                              by {t.requester.fullName || t.requester.name || t.requester.email}
                            </div>
                          )}
                        </td>
                        <td className="text-muted">{categoryName}</td>
                        <td>{getPriorityBadge(t.requestedPriority)}</td>
                        <td>{getPriorityBadge(t.itPriority)}</td>
                        <td>{getStatusBadge(t.currentStatus)}</td>
                        <td>
                          {t.owner ? (
                            <span className="fw-medium text-dark">{t.owner.fullName}</span>
                          ) : (
                            <span className="text-muted fst-italic">Unassigned</span>
                          )}
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success py-1 px-2"
                            style={{ fontSize: "0.75rem", borderRadius: "4px" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTicket(t.id);
                            }}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View (< 768px, AC-22) */}
          <div className="d-block d-md-none mb-4" data-testid="mobile-ticket-cards">
            {tickets.map((t) => {
              const categoryName = typeof t.category === "string" ? t.category : t.category?.name || "-";
              return (
                <div
                  key={t.id}
                  className="card p-3 mb-2 shadow-sm"
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "8px",
                    border: "1px solid #DDE5E0",
                    cursor: "pointer",
                    minHeight: "44px",
                  }}
                  onClick={() => onSelectTicket(t.id)}
                >
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold" style={{ color: "#006B3C" }}>
                      {t.ticketNumber}
                    </span>
                    <div className="d-flex gap-1">
                      {getStatusBadge(t.currentStatus)}
                      {getPriorityBadge(t.itPriority)}
                    </div>
                  </div>

                  <div
                    className="fw-medium text-dark mb-2"
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {t.summary}
                  </div>

                  <div className="d-flex justify-content-between align-items-center text-muted small pt-2 border-top">
                    <div>
                      <span>{categoryName}</span>
                      {t.requester && (
                        <span> • {t.requester.fullName || t.requester.name || t.requester.email}</span>
                      )}
                    </div>
                    <div>
                      {t.owner ? (
                        <span className="badge bg-light text-dark border">{t.owner.fullName}</span>
                      ) : (
                        <span className="badge bg-light text-muted border">Unassigned</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-2 mb-4">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3"
                disabled={currentPage <= 1 || loading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{ borderRadius: "6px", minHeight: "36px" }}
              >
                &lt; Previous
              </button>

              <span className="small text-muted px-2">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{ borderRadius: "6px", minHeight: "36px" }}
              >
                Next &gt;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
