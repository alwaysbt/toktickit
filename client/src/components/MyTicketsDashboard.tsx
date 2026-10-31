import React, { useState, useEffect, useCallback } from "react";
import { useRequester } from "../context/RequesterContext";
import { fetchTickets, fetchCategories } from "../api";
import type { Ticket, Category } from "../types";

interface MyTicketsDashboardProps {
  onCreateTicket: () => void;
  onSelectTicket?: (ticketId: number) => void;
  initialStatus?: string;
}

export const MyTicketsDashboard: React.FC<MyTicketsDashboardProps> = ({
  onCreateTicket,
  onSelectTicket,
  initialStatus,
}) => {
  const { currentRequester, openSelector } = useRequester();

  // Reference Data
  const [categories, setCategories] = useState<Category[]>([]);

  // Query / Filter State
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "">("");
  const [selectedPriority, setSelectedPriority] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>(initialStatus || "");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 8;

  // Data & Status State
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [totalTickets, setTotalTickets] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load Categories on mount
  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((err) => console.error("Error loading categories:", err));
  }, []);

  // Fetch Tickets when filters or requester changes
  const loadTickets = useCallback(async () => {
    if (!currentRequester) {
      setTickets([]);
      setTotalTickets(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetchTickets({
        requesterId: currentRequester.id,
        search: searchTerm.trim() || undefined,
        categoryId: selectedCategoryId !== "" ? Number(selectedCategoryId) : undefined,
        requestedPriority: selectedPriority || undefined,
        currentStatus: selectedStatus || undefined,
        page: currentPage,
        pageSize,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      setTickets(res.data);
      setTotalTickets(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load tickets";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [currentRequester, searchTerm, selectedCategoryId, selectedPriority, selectedStatus, currentPage]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleClearFilters = () => {
    setSearchTerm("");
    setSelectedCategoryId("");
    setSelectedPriority("");
    setSelectedStatus("");
    setCurrentPage(1);
  };

  const formatDate = (isoString: string) => {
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

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority.toUpperCase()) {
      case "LOW":
        return "badge zg-badge-low";
      case "MEDIUM":
        return "badge zg-badge-medium";
      case "HIGH":
        return "badge zg-badge-high";
      case "CRITICAL":
        return "badge zg-badge-critical";
      default:
        return "badge bg-secondary";
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "new":
        return "zg-badge-new";
      case "in progress":
        return "zg-badge-in-progress";
      case "resolved":
        return "zg-badge-resolved";
      default:
        return "badge bg-secondary";
    }
  };

  if (!currentRequester) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 540, margin: "0 auto" }}>
        <div className="fs-1 mb-2">👤</div>
        <h4 className="fw-bold text-dark mb-2">No Requester Selected</h4>
        <p className="text-muted mb-4">
          Please choose a simulated Development Requester to view and manage tickets.
        </p>
        <button type="button" className="btn btn-zg-primary px-4" onClick={openSelector}>
          Select Development Requester
        </button>
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(searchTerm) ||
    selectedCategoryId !== "" ||
    Boolean(selectedPriority) ||
    Boolean(selectedStatus);

  const startItem = totalTickets === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalTickets);

  return (
    <div>
      {/* Screen Title & Action Bar */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">My Tickets</h1>
          <p className="text-muted mb-0">View and track all of your support requests.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-sm btn-zg-outline"
              onClick={handleClearFilters}
            >
              🔄 Clear Filters
            </button>
          )}
          <button
            type="button"
            className="btn btn-zg-primary shadow-sm"
            onClick={onCreateTicket}
          >
            + Create Ticket
          </button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div className="zg-card p-3 mb-4 shadow-sm">
        <div className="row g-2 align-items-center">
          {/* Search */}
          <div className="col-12 col-md-4">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted" style={{ borderColor: "var(--zg-border-neutral)" }}>
                🔍
              </span>
              <input
                type="text"
                className="form-control zg-input border-start-0"
                placeholder="Search by ticket number or summary..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="col-6 col-md-3">
            <select
              aria-label="Category Filter"
              className="form-select zg-input"
              value={selectedCategoryId}
              onChange={(e) => {
                setSelectedCategoryId(e.target.value === "" ? "" : Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="col-6 col-md-3">
            <select
              aria-label="Priority Filter"
              className="form-select zg-input"
              value={selectedPriority}
              onChange={(e) => {
                setSelectedPriority(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="col-12 col-md-2">
            <select
              aria-label="Status Filter"
              className="form-select zg-input"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger mb-4" role="alert">
          <strong>Error loading tickets:</strong> {error}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={loadTickets}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Spinner */}
      {loading ? (
        <div className="zg-card p-5 text-center">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading tickets...</span>
          </div>
          <p className="text-muted mt-2 mb-0 small">Fetching tickets...</p>
        </div>
      ) : tickets.length === 0 ? (
        /* Empty / No-Results States */
        <div className="zg-card p-5 text-center">
          {hasActiveFilters ? (
            <div>
              <div className="fs-1 mb-2">🔎</div>
              <h5 className="fw-semibold text-dark">No Matching Tickets</h5>
              <p className="text-muted small mb-3">
                No tickets match the current search keyword or filter settings.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-zg-outline"
                onClick={handleClearFilters}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div>
              <div className="fs-1 mb-2">📋</div>
              <h5 className="fw-semibold text-dark">No Tickets Submitted Yet</h5>
              <p className="text-muted small mb-3">
                You haven&apos;t created any IT support tickets under <strong>{currentRequester.name}</strong> yet.
              </p>
              <button
                type="button"
                className="btn btn-zg-primary"
                onClick={onCreateTicket}
              >
                + Create Your First Ticket
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Data Table (Desktop & Tablet) */
        <div className="zg-card overflow-hidden shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: "#F5F7F6", color: "#1C2D24" }}>
                <tr className="small text-uppercase fw-semibold">
                  <th scope="col" className="py-3 px-3">Ticket No</th>
                  <th scope="col" className="py-3">Created Date</th>
                  <th scope="col" className="py-3" style={{ minWidth: 220 }}>Summary</th>
                  <th scope="col" className="py-3">Category</th>
                  <th scope="col" className="py-3">Related System</th>
                  <th scope="col" className="py-3">Priority</th>
                  <th scope="col" className="py-3">Status</th>
                  <th scope="col" className="py-3 text-center">Files</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    style={{ cursor: onSelectTicket ? "pointer" : "default" }}
                    onClick={() => onSelectTicket && onSelectTicket(t.id)}
                  >
                    <td className="px-3 fw-bold text-success" style={{ whiteSpace: "nowrap" }}>
                      {t.ticketNumber}
                    </td>
                    <td className="small text-muted" style={{ whiteSpace: "nowrap" }}>
                      {formatDate(t.createdAt)}
                    </td>
                    <td>
                      <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: 320 }}>
                        {t.summary}
                      </div>
                    </td>
                    <td>
                      <span className="small text-secondary">
                        {typeof t.category === "object" ? t.category?.name : t.category || "-"}
                      </span>
                    </td>
                    <td>
                      <span className="small text-secondary">
                        {typeof t.relatedSystem === "object" ? t.relatedSystem?.name : t.relatedSystem || "-"}
                      </span>
                    </td>
                    <td>
                      <span className={getPriorityBadgeClass(t.requestedPriority)}>
                        {t.requestedPriority}
                      </span>
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(t.currentStatus)}>
                        {t.currentStatus}
                      </span>
                    </td>
                    <td className="text-center small text-muted">
                      {t.attachmentCount && t.attachmentCount > 0 ? (
                        <span className="badge bg-light text-dark border">
                          📎 {t.attachmentCount}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="p-3 bg-light border-top d-flex flex-wrap align-items-center justify-content-between gap-2 small">
            <div className="text-muted">
              Showing <strong>{startItem}</strong> to <strong>{endItem}</strong> of <strong>{totalTickets}</strong> tickets
            </div>

            <nav aria-label="Ticket list pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${currentPage <= 1 ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                  >
                    &laquo; Previous
                  </button>
                </li>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <li
                    key={pageNum}
                    className={`page-item ${currentPage === pageNum ? "active" : ""}`}
                  >
                    <button
                      type="button"
                      className="page-link"
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  </li>
                ))}

                <li className={`page-item ${currentPage >= totalPages ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                  >
                    Next &raquo;
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
};
