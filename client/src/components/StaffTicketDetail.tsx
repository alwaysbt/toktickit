import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  fetchStaffTicketDetail,
  fetchStaffUsers,
  updateTicketOwnership,
  updateTicketPriority,
  updateTicketStatus,
  createComment,
  createNote,
  getAttachmentDownloadUrl,
} from "../api";
import type { Ticket, StaffUser, Priority } from "../types";
import { ActionsTakenSection } from "./ActionsTakenSection";

interface StaffTicketDetailProps {
  ticketId: number;
  onBack: () => void;
}

const PERMITTED_STATUS_TRANSITIONS: Record<string, string[]> = {
  New: ["Open", "Cancelled"],
  Open: ["In Progress", "Waiting for Requester", "Resolved", "Cancelled"],
  "In Progress": ["Waiting for Requester", "Resolved", "Cancelled"],
  "Waiting for Requester": ["In Progress", "Resolved", "Cancelled"],
  Resolved: ["Closed", "Reopened"],
  Closed: ["Reopened"],
  Reopened: ["In Progress", "Cancelled"],
  Cancelled: [],
};

const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export const StaffTicketDetail: React.FC<StaffTicketDetailProps> = ({
  ticketId,
  onBack,
}) => {
  const { user: currentUser } = useAuth();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Operational controls state
  const [updatingOwner, setUpdatingOwner] = useState<boolean>(false);
  const [ownerMsg, setOwnerMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [updatingPriority, setUpdatingPriority] = useState<boolean>(false);
  const [priorityMsg, setPriorityMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState<boolean>(false);

  // Stale update / Concurrency conflict state (AC-08 / BR-09)
  const [conflictModalOpen, setConflictModalOpen] = useState<boolean>(false);
  const [conflictMessage, setConflictMessage] = useState<string>("");

  // Collaboration state
  const [collabTab, setCollabTab] = useState<"comments" | "notes">("comments");
  const [commentContent, setCommentContent] = useState<string>("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [submittingComment, setSubmittingComment] = useState<boolean>(false);

  const [noteContent, setNoteContent] = useState<string>("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [submittingNote, setSubmittingNote] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ticketData, usersData] = await Promise.all([
        fetchStaffTicketDetail(ticketId),
        fetchStaffUsers().catch(() => [] as StaffUser[]),
      ]);
      setTicket(ticketData);
      setStaffUsers(usersData);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load ticket";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatDate = (isoString?: string | null) => {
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

  const getPriorityBadgeClass = (priority?: string) => {
    switch (priority?.toUpperCase()) {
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

  const getStatusBadgeClass = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "new":
        return "zg-badge-new";
      case "open":
        return "zg-badge-open";
      case "in progress":
        return "zg-badge-in-progress";
      case "waiting for requester":
        return "zg-badge-waiting";
      case "resolved":
        return "zg-badge-resolved";
      case "closed":
        return "zg-badge-closed";
      case "cancelled":
        return "zg-badge-cancelled";
      case "reopened":
        return "zg-badge-reopened";
      default:
        return "badge bg-secondary";
    }
  };

  // Ownership handlers
  const handleClaimTicket = async () => {
    if (!ticket) return;
    setUpdatingOwner(true);
    setOwnerMsg(null);
    try {
      const updated = await updateTicketOwnership(ticket.id, { claim: true });
      setTicket((prev) => (prev ? { ...prev, ownerId: updated.ownerId, owner: updated.owner } : prev));
      setOwnerMsg({ text: "Ticket claimed successfully.", isError: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to claim ticket";
      setOwnerMsg({ text: message, isError: true });
    } finally {
      setUpdatingOwner(false);
    }
  };

  const handleOwnerChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!ticket) return;
    const value = e.target.value;
    const newOwnerId = value === "" ? null : Number(value);

    setUpdatingOwner(true);
    setOwnerMsg(null);
    try {
      const updated = await updateTicketOwnership(ticket.id, { ownerId: newOwnerId });
      setTicket((prev) => (prev ? { ...prev, ownerId: updated.ownerId, owner: updated.owner } : prev));
      setOwnerMsg({ text: "Ownership updated successfully.", isError: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update ownership";
      setOwnerMsg({ text: message, isError: true });
    } finally {
      setUpdatingOwner(false);
    }
  };

  // IT Priority handler
  const handlePriorityChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!ticket) return;
    const newPriority = e.target.value as Priority;
    if (!PRIORITIES.includes(newPriority)) return;

    setUpdatingPriority(true);
    setPriorityMsg(null);
    try {
      const updated = await updateTicketPriority(ticket.id, newPriority);
      setTicket((prev) => (prev ? { ...prev, itPriority: updated.itPriority } : prev));
      setPriorityMsg({ text: "IT Priority updated successfully.", isError: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update IT priority";
      setPriorityMsg({ text: message, isError: true });
    } finally {
      setUpdatingPriority(false);
    }
  };

  // Status handler with confirmation for Resolved and Closed
  const handleStatusSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    if (!selected || selected === ticket?.currentStatus) return;

    if (selected === "Resolved" || selected === "Closed") {
      setPendingStatus(selected);
      setShowStatusConfirm(true);
    } else {
      executeStatusUpdate(selected);
    }
  };

  const executeStatusUpdate = async (newStatus: string) => {
    if (!ticket) return;
    setUpdatingStatus(true);
    setStatusMsg(null);
    try {
      const updated = await updateTicketStatus(ticket.id, newStatus, ticket.updatedAt);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              currentStatus: updated.currentStatus,
              updatedAt: updated.updatedAt,
              requesterResolved: updated.requesterResolved ?? prev.requesterResolved,
            }
          : prev
      );
      setStatusMsg({ text: `Status updated to ${newStatus}.`, isError: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update status";
      const isConflict =
        (err as any)?.isConflict ||
        (err as any)?.status === 409 ||
        message.toLowerCase().includes("conflict") ||
        message.toLowerCase().includes("another user");

      if (isConflict) {
        setConflictMessage(message);
        setConflictModalOpen(true);
      } else {
        setStatusMsg({ text: message, isError: true });
      }
    } finally {
      setUpdatingStatus(false);
      setShowStatusConfirm(false);
      setPendingStatus(null);
    }
  };

  // Public Comment submit
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    const trimmed = commentContent.trim();
    if (!trimmed) {
      setCommentError("Comment cannot be empty.");
      return;
    }
    if (trimmed.length > 1000) {
      setCommentError("Comment must not exceed 1000 characters.");
      return;
    }

    setSubmittingComment(true);
    setCommentError(null);
    try {
      const newComment = await createComment(ticket.id, trimmed);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              publicComments: [...(prev.publicComments || []), newComment],
            }
          : prev
      );
      setCommentContent("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to post comment";
      setCommentError(message);
    } finally {
      setSubmittingComment(false);
    }
  };

  // Internal Note submit
  const handlePostNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    const trimmed = noteContent.trim();
    if (!trimmed) {
      setNoteError("Internal note cannot be empty.");
      return;
    }
    if (trimmed.length > 1000) {
      setNoteError("Internal note must not exceed 1000 characters.");
      return;
    }

    setSubmittingNote(true);
    setNoteError(null);
    try {
      const newNote = await createNote(ticket.id, trimmed);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              internalNotes: [...(prev.internalNotes || []), newNote],
            }
          : prev
      );
      setNoteContent("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to add internal note";
      setNoteError(message);
    } finally {
      setSubmittingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 1080, margin: "0 auto" }}>
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading ticket details...</span>
        </div>
        <p className="text-muted mt-2 mb-0 small">Fetching operational ticket details...</p>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 720, margin: "0 auto" }}>
        <div className="fs-1 text-danger mb-3">⚠️</div>
        <h3 className="fw-bold text-dark mb-2">Error Loading Ticket</h3>
        <p className="text-muted mb-4">{error || "Unable to locate the operational ticket."}</p>
        <button type="button" className="btn btn-zg-primary px-4" onClick={onBack}>
          &larr; Back to Queue
        </button>
      </div>
    );
  }

  const activeAttachments = ticket.attachments?.filter((a) => !a.isRemoved) || [];
  const removedAttachments = ticket.attachments?.filter((a) => a.isRemoved) || [];
  const rawTransitions = PERMITTED_STATUS_TRANSITIONS[ticket.currentStatus] || [];
  const allowedTransitions =
    ticket.currentStatus === "Closed" && currentUser?.role !== "ADMINISTRATOR"
      ? []
      : rawTransitions;
  const isOwnerCurrent = ticket.ownerId === currentUser?.id;

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      {/* Breadcrumb Navigation */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item">
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none fw-semibold"
                style={{ color: "var(--zg-secondary-green)" }}
                onClick={onBack}
              >
                Ticket Queue
              </button>
            </li>
            <li className="breadcrumb-item active text-muted" aria-current="page">
              {ticket.ticketNumber}
            </li>
          </ol>
        </nav>
        <button type="button" className="btn btn-sm btn-zg-outline" onClick={onBack}>
          &larr; Back to Queue
        </button>
      </div>

      {/* Requester Resolution Callout Banner */}
      {ticket.requesterResolved && (
        <div
          className="alert alert-success d-flex align-items-center mb-3 shadow-sm border-0"
          style={{ backgroundColor: "#E8F5E9", color: "#2E7D32" }}
          data-testid="advisory-resolution-banner"
        >
          <span className="me-2 fs-5">✓</span>
          <div>
            <strong>Requester indicated this issue appears resolved.</strong>
            <span className="ms-2 small text-muted">
              (Please verify and formally update status to Resolved or Closed below.)
            </span>
          </div>
        </div>
      )}

      {/* Main 2-Column Responsive Grid */}
      <div className="row g-4">
        {/* Left Column: Ticket Details, Attachments, Comments/Notes */}
        <div className="col-12 col-lg-8">
          {/* Header Card */}
          <div className="zg-card p-4 mb-4 shadow-sm">
            <div className="d-flex flex-wrap align-items-center justify-content-between border-bottom pb-3 mb-3 gap-2">
              <div>
                <span className="small text-muted text-uppercase fw-semibold">IT Helpdesk Ticket</span>
                <h2 className="h4 fw-bold text-dark mb-0">{ticket.ticketNumber}</h2>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className={getStatusBadgeClass(ticket.currentStatus)}>{ticket.currentStatus}</span>
                <span className={getPriorityBadgeClass(ticket.itPriority || ticket.requestedPriority)}>
                  IT Priority: {ticket.itPriority || ticket.requestedPriority}
                </span>
              </div>
            </div>

            {/* Read-Only Information Grid */}
            <div className="row g-3 mb-3">
              <div className="col-12 col-sm-6">
                <label className="zg-label small text-muted mb-1">Requester</label>
                <div
                  className="p-2 border rounded text-dark"
                  style={{ backgroundColor: "var(--zg-read-only-bg)" }}
                >
                  <div className="fw-semibold">
                    {ticket.requester?.fullName || ticket.requester?.name || `User #${ticket.requesterId}`}
                  </div>
                  <div className="small text-muted">{ticket.requester?.email || "-"}</div>
                </div>
              </div>

              <div className="col-12 col-sm-6">
                <label className="zg-label small text-muted mb-1">Category & System</label>
                <div
                  className="p-2 border rounded text-dark"
                  style={{ backgroundColor: "var(--zg-read-only-bg)" }}
                >
                  <div className="fw-semibold">
                    {typeof ticket.category === "object" ? ticket.category?.name : ticket.category || "Unassigned"}
                  </div>
                  <div className="small text-muted">
                    System: {typeof ticket.relatedSystem === "object" ? ticket.relatedSystem?.name : ticket.relatedSystem || "None"}
                  </div>
                </div>
              </div>

              <div className="col-12 col-sm-6">
                <label className="zg-label small text-muted mb-1">Requested Priority (Requester)</label>
                <div>
                  <span className={getPriorityBadgeClass(ticket.requestedPriority)}>
                    {ticket.requestedPriority}
                  </span>
                </div>
              </div>

              <div className="col-12 col-sm-6">
                <label className="zg-label small text-muted mb-1">Created & Last Updated</label>
                <div className="small text-muted">
                  Created: {formatDate(ticket.createdAt)}
                  <br />
                  Updated: {formatDate(ticket.updatedAt)}
                </div>
              </div>
            </div>

            {/* Read-Only Summary */}
            <div className="mb-3">
              <label className="zg-label small text-muted mb-1">Summary</label>
              <div
                className="p-2 border rounded fw-bold text-dark"
                style={{ backgroundColor: "var(--zg-read-only-bg)" }}
              >
                {ticket.summary}
              </div>
            </div>

            {/* Read-Only Description */}
            <div>
              <label className="zg-label small text-muted mb-1">Description</label>
              <div
                className="p-3 border rounded text-dark"
                style={{
                  backgroundColor: "var(--zg-read-only-bg)",
                  whiteSpace: "pre-wrap",
                  minHeight: 80,
                }}
              >
                {ticket.description}
              </div>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="zg-card p-4 mb-4 shadow-sm">
            <h3 className="h6 fw-bold text-dark mb-3">
              Attachments ({activeAttachments.length})
            </h3>
            {activeAttachments.length === 0 && removedAttachments.length === 0 ? (
              <p className="text-muted small fst-italic mb-0">No attachments provided.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {activeAttachments.map((att) => (
                  <li
                    key={att.id}
                    className="list-group-item d-flex justify-content-between align-items-center px-0 py-2"
                  >
                    <div>
                      <span className="me-2">📎</span>
                      <span className="fw-semibold text-dark">{att.originalName}</span>
                      <span className="ms-2 small text-muted">({(att.sizeBytes / 1024).toFixed(1)} KB)</span>
                    </div>
                    <a
                      href={getAttachmentDownloadUrl(att.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-zg-outline"
                    >
                      Download
                    </a>
                  </li>
                ))}
                {removedAttachments.map((att) => (
                  <li
                    key={att.id}
                    className="list-group-item px-0 py-2 text-muted small"
                  >
                    <span className="me-2">🗑️</span>
                    <s className="text-secondary">{att.originalName}</s>
                    <span className="ms-2 badge bg-light text-danger border">Soft-Removed</span>
                    {att.removalReason && (
                      <div className="fst-italic text-secondary ms-4">
                        Reason: {att.removalReason}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Actions Taken Section (Lab 4 Sprint) */}
          <ActionsTakenSection
            ticketId={ticket.id}
            initialActions={ticket.actionsTaken}
            canManage={true}
            currentUser={
              currentUser
                ? {
                    id: currentUser.id,
                    fullName: currentUser.fullName,
                    role: currentUser.role,
                  }
                : null
            }
            onActionsUpdated={(newActions) => {
              setTicket((prev) => (prev ? { ...prev, actionsTaken: newActions } : prev));
            }}
          />

          {/* Collaboration Stream (Public Comments vs Internal Notes) */}
          <div className="zg-card shadow-sm mb-4">
            {/* Tabs */}
            <div className="border-bottom px-3 pt-3">
              <ul className="nav nav-tabs border-0">
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link fw-semibold ${collabTab === "comments" ? "active text-success border-bottom-0" : "text-muted"}`}
                    onClick={() => setCollabTab("comments")}
                  >
                    💬 Public Comments ({ticket.publicComments?.length || 0})
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link fw-semibold ${collabTab === "notes" ? "active text-warning border-bottom-0" : "text-muted"}`}
                    onClick={() => setCollabTab("notes")}
                    style={{ color: collabTab === "notes" ? "#E65100" : undefined }}
                  >
                    🔒 Internal Notes ({ticket.internalNotes?.length || 0})
                  </button>
                </li>
              </ul>
            </div>

            <div className="p-4">
              {/* Tab 1: Public Comments */}
              {collabTab === "comments" && (
                <div>
                  <div className="mb-4">
                    {ticket.publicComments && ticket.publicComments.length > 0 ? (
                      ticket.publicComments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="zg-public-comment p-3 mb-3"
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-bold text-dark small">
                              {cmt.author?.fullName || "User"}
                              <span className="badge bg-light text-success border ms-2 small">
                                {cmt.author?.role === "REQUESTER" ? "Requester" : cmt.author?.role === "IT_STAFF" ? "IT Staff" : "Admin"}
                              </span>
                            </span>
                            <span className="text-muted small">{formatDate(cmt.createdAt)}</span>
                          </div>
                          <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                            {cmt.content}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted small fst-italic">No public comments yet.</p>
                    )}
                  </div>

                  {/* Add Public Comment Form */}
                  <form onSubmit={handlePostComment}>
                    <div className="mb-2">
                      <label htmlFor="public-comment-input" className="zg-label small">
                        New Public Comment
                      </label>
                      <textarea
                        id="public-comment-input"
                        rows={3}
                        className={`form-control zg-input ${commentError ? "is-invalid" : ""}`}
                        placeholder="Type a message visible to the requester and IT staff..."
                        value={commentContent}
                        onChange={(e) => {
                          setCommentContent(e.target.value);
                          if (commentError) setCommentError(null);
                        }}
                        disabled={submittingComment}
                      />
                      {commentError && <div className="zg-error-feedback">{commentError}</div>}
                    </div>
                    <div className="d-flex justify-content-end">
                      <button
                        type="submit"
                        className="btn btn-zg-primary btn-sm px-3"
                        disabled={submittingComment || !commentContent.trim()}
                      >
                        {submittingComment ? "Posting..." : "Post Public Comment"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Tab 2: Internal Notes */}
              {collabTab === "notes" && (
                <div>
                  <div className="alert alert-warning py-2 px-3 small mb-3 border-warning" style={{ backgroundColor: "#FFF8E1" }}>
                    🔒 <strong>Internal Note:</strong> Strictly visible to IT Staff and Administrators only. Requesters cannot see this.
                  </div>

                  <div className="mb-4">
                    {ticket.internalNotes && ticket.internalNotes.length > 0 ? (
                      ticket.internalNotes.map((note) => (
                        <div
                          key={note.id}
                          className="zg-internal-note p-3 mb-3"
                        >
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-bold text-dark small">
                              {note.author?.fullName || "Staff"}
                              <span className="badge bg-warning text-dark border ms-2 small">
                                {note.author?.role === "ADMINISTRATOR" ? "Admin" : "IT Staff"}
                              </span>
                            </span>
                            <span className="text-muted small">{formatDate(note.createdAt)}</span>
                          </div>
                          <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                            {note.content}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted small fst-italic">No internal notes recorded yet.</p>
                    )}
                  </div>

                  {/* Add Internal Note Form */}
                  <form onSubmit={handlePostNote}>
                    <div className="mb-2">
                      <label htmlFor="internal-note-input" className="zg-label small">
                        New Internal Note
                      </label>
                      <textarea
                        id="internal-note-input"
                        rows={3}
                        className={`form-control zg-input ${noteError ? "is-invalid" : ""}`}
                        placeholder="Add private investigation findings, diagnostic logs, or handover notes..."
                        value={noteContent}
                        onChange={(e) => {
                          setNoteContent(e.target.value);
                          if (noteError) setNoteError(null);
                        }}
                        disabled={submittingNote}
                      />
                      {noteError && <div className="zg-error-feedback">{noteError}</div>}
                    </div>
                    <div className="d-flex justify-content-end">
                      <button
                        type="submit"
                        className="btn btn-warning btn-sm px-3 fw-semibold text-dark"
                        style={{ backgroundColor: "#FFE082", borderColor: "#FFD54F" }}
                        disabled={submittingNote || !noteContent.trim()}
                      >
                        {submittingNote ? "Saving..." : "Add Internal Note"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Operational Controls Card */}
        <div className="col-12 col-lg-4">
          <div className="zg-card p-4 shadow-sm mb-4">
            <h3 className="h6 fw-bold text-dark border-bottom pb-2 mb-3">
              Operational Controls
            </h3>

            {/* Control 1: Ticket Ownership */}
            <div className="mb-4">
              <label htmlFor="ticket-owner-select" className="zg-label d-flex justify-content-between align-items-center mb-1">
                <span>Ticket Owner</span>
                {!isOwnerCurrent && (
                  <button
                    type="button"
                    className="btn btn-link p-0 small text-decoration-none"
                    style={{ color: "var(--zg-primary-green)", fontSize: "0.8rem" }}
                    onClick={handleClaimTicket}
                    disabled={updatingOwner}
                  >
                    Claim Ticket
                  </button>
                )}
              </label>
              <select
                id="ticket-owner-select"
                className="form-select form-select-sm zg-input"
                value={ticket.ownerId ?? ""}
                onChange={handleOwnerChange}
                disabled={updatingOwner}
              >
                <option value="">Unassigned</option>
                {staffUsers.map((su) => (
                  <option key={su.id} value={su.id}>
                    {su.fullName} ({su.role === "ADMINISTRATOR" ? "Admin" : "IT Staff"})
                  </option>
                ))}
              </select>
              {ownerMsg && (
                <div className={`small mt-1 ${ownerMsg.isError ? "text-danger" : "text-success"}`}>
                  {ownerMsg.text}
                </div>
              )}
            </div>

            {/* Control 2: IT Priority */}
            <div className="mb-4">
              <label htmlFor="it-priority-select" className="zg-label mb-1">
                IT Priority
              </label>
              <select
                id="it-priority-select"
                className="form-select form-select-sm zg-input"
                value={ticket.itPriority || ticket.requestedPriority}
                onChange={handlePriorityChange}
                disabled={updatingPriority}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {priorityMsg && (
                <div className={`small mt-1 ${priorityMsg.isError ? "text-danger" : "text-success"}`}>
                  {priorityMsg.text}
                </div>
              )}
            </div>

            {/* Control 3: Status Transition */}
            <div className="mb-3">
              <label htmlFor="ticket-status-select" className="zg-label mb-1">
                Current Status
              </label>
              <select
                id="ticket-status-select"
                className="form-select form-select-sm zg-input"
                value={ticket.currentStatus}
                onChange={handleStatusSelect}
                disabled={updatingStatus || allowedTransitions.length === 0}
              >
                <option value={ticket.currentStatus} disabled>
                  {ticket.currentStatus} (Current)
                </option>
                {allowedTransitions.map((st) => (
                  <option key={st} value={st}>
                    &rarr; {st}
                  </option>
                ))}
              </select>
              {allowedTransitions.length === 0 && (
                <div className="small text-muted mt-1 fst-italic">
                  Terminal status reached (no further transitions permitted).
                </div>
              )}
              {statusMsg && (
                <div className={`small mt-1 ${statusMsg.isError ? "text-danger" : "text-success"}`}>
                  {statusMsg.text}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Resolved or Closed Transition */}
      {showStatusConfirm && pendingStatus && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow">
              <div className="modal-header border-bottom-0 pb-0">
                <h5 className="modal-title fw-bold text-dark">
                  Confirm Status Change
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowStatusConfirm(false)}
                />
              </div>
              <div className="modal-body py-3">
                <p className="text-dark mb-0">
                  Are you sure you want to transition this ticket to{" "}
                  <strong>{pendingStatus}</strong>?
                </p>
                {pendingStatus === "Resolved" && (
                  <p className="small text-muted mt-2 mb-0">
                    The ticket will be marked as resolved and can be verified by the requester.
                  </p>
                )}
                {pendingStatus === "Closed" && (
                  <p className="small text-muted mt-2 mb-0">
                    The ticket will be formally closed. It can only be transitioned back via Reopened.
                  </p>
                )}
              </div>
              <div className="modal-footer border-top-0 pt-0">
                <button
                  type="button"
                  className="btn btn-sm btn-zg-outline px-3"
                  onClick={() => setShowStatusConfirm(false)}
                  disabled={updatingStatus}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-zg-primary px-3"
                  onClick={() => executeStatusUpdate(pendingStatus)}
                  disabled={updatingStatus}
                >
                  {updatingStatus ? "Updating..." : `Confirm ${pendingStatus}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Optimistic Concurrency Conflict Modal (AC-08 / BR-09 / UI-05) */}
      {conflictModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          role="dialog"
          aria-modal="true"
          data-testid="conflict-modal"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow border-danger">
              <div className="modal-header bg-light border-bottom py-3">
                <h5 className="modal-title fw-bold text-danger d-flex align-items-center gap-2 mb-0">
                  <span>⚠️</span>
                  <span>Ticket Updated by Another User</span>
                </h5>
              </div>
              <div className="modal-body py-4">
                <p className="text-dark mb-2 fw-semibold">
                  {conflictMessage ||
                    "This ticket has been updated by another user while you were viewing it. Please reload the ticket to view the latest status before making changes."}
                </p>
                <div className="small text-muted fst-italic">
                  Reloading will refresh the ticket state, ownership, and activity stream.
                </div>
              </div>
              <div className="modal-footer border-top py-3">
                <button
                  type="button"
                  className="btn btn-zg-primary px-4"
                  data-testid="reload-ticket-button"
                  onClick={async () => {
                    setConflictModalOpen(false);
                    await loadData();
                  }}
                  style={{ minHeight: 44 }}
                >
                  Reload Ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
