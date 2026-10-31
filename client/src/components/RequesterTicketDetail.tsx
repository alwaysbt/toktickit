import React, { useState, useEffect, useCallback } from "react";
import { useRequester } from "../context/RequesterContext";
import {
  fetchTicketDetail,
  uploadAttachment,
  removeAttachment,
  getAttachmentDownloadUrl,
  indicateResolved,
  createComment,
} from "../api";
import type { Ticket, Attachment } from "../types";
import { ActionsTakenSection } from "./ActionsTakenSection";

interface RequesterTicketDetailProps {
  ticketId: number;
  onBack: () => void;
}

export const RequesterTicketDetail: React.FC<RequesterTicketDetailProps> = ({
  ticketId,
  onBack,
}) => {
  const { currentRequester, openSelector } = useRequester();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState<boolean>(false);

  // Attachment upload state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Attachment removal modal state
  const [removalTarget, setRemovalTarget] = useState<Attachment | null>(null);
  const [removalReason, setRemovalReason] = useState<string>("");
  const [removalReasonError, setRemovalReasonError] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  // Tab state
  const [activeTab, setActiveTab] = useState<"attachments" | "comments">("attachments");

  // Requester resolution state
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [showResolveModal, setShowResolveModal] = useState<boolean>(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Comment state
  const [commentContent, setCommentContent] = useState<string>("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [submittingComment, setSubmittingComment] = useState<boolean>(false);

  const loadTicket = useCallback(async () => {
    if (!currentRequester) {
      setTicket(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setIsForbidden(false);

    try {
      const data = await fetchTicketDetail(ticketId, currentRequester.id);
      setTicket(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load ticket";
      if (message.includes("403") || message.toLowerCase().includes("permission") || message.toLowerCase().includes("access denied") || message.toLowerCase().includes("forbidden")) {
        setIsForbidden(true);
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [ticketId, currentRequester]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

  // Upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentRequester || !ticket) return;

    setUploadError(null);

    // Validate type
    const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      setUploadError("Invalid file type. Only JPG, PNG, WEBP, and PDF files are permitted.");
      e.target.value = "";
      return;
    }

    // Validate size (5 MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds maximum allowed size of 5 MB.");
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      await uploadAttachment(ticket.id, file, currentRequester.id);
      await loadTicket();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload attachment";
      setUploadError(msg);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // Open removal modal
  const openRemovalModal = (attachment: Attachment) => {
    setRemovalTarget(attachment);
    setRemovalReason("");
    setRemovalReasonError(null);
    setRemoveError(null);
  };

  // Close removal modal
  const closeRemovalModal = () => {
    setRemovalTarget(null);
    setRemovalReason("");
    setRemovalReasonError(null);
    setRemoveError(null);
  };

  // Confirm soft-removal
  const handleConfirmRemoval = async () => {
    if (!removalTarget || !currentRequester) return;

    const trimmed = removalReason.trim();
    if (!trimmed || trimmed.length < 3) {
      setRemovalReasonError("A removal reason of at least 3 characters is mandatory.");
      return;
    }
    if (trimmed.length > 255) {
      setRemovalReasonError("Removal reason cannot exceed 255 characters.");
      return;
    }

    setIsRemoving(true);
    setRemoveError(null);

    try {
      await removeAttachment(removalTarget.id, currentRequester.id, trimmed);
      closeRemovalModal();
      await loadTicket();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to remove attachment";
      setRemoveError(msg);
    } finally {
      setIsRemoving(false);
    }
  };

  // Confirm resolution intent
  const handleConfirmResolve = async () => {
    if (!ticket) return;
    setIsResolving(true);
    setResolveError(null);
    try {
      await indicateResolved(ticket.id);
      setTicket((prev) => (prev ? { ...prev, requesterResolved: true } : prev));
      setShowResolveModal(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to record resolution";
      setResolveError(message);
    } finally {
      setIsResolving(false);
    }
  };

  // Submit public comment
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


  if (!currentRequester) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 540, margin: "0 auto" }}>
        <div className="fs-1 mb-2">👤</div>
        <h4 className="fw-bold text-dark mb-2">No Requester Selected</h4>
        <p className="text-muted mb-4">
          Please select a simulated Development Requester to view ticket details.
        </p>
        <button type="button" className="btn btn-zg-primary px-4" onClick={openSelector}>
          Select Development Requester
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 1080, margin: "0 auto" }}>
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading ticket details...</span>
        </div>
        <p className="text-muted mt-2 mb-0 small">Fetching ticket details...</p>
      </div>
    );
  }

  if (isForbidden || (error && (error.includes("403") || error.toLowerCase().includes("access denied") || error.toLowerCase().includes("forbidden")))) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 720, margin: "0 auto" }}>
        <div className="fs-1 text-danger mb-3">🚫</div>
        <h3 className="fw-bold text-danger mb-2">Access Denied</h3>
        <p className="text-muted mb-4">
          You do not have permission to view or manage tickets owned by another requester.
        </p>
        <button type="button" className="btn btn-zg-primary px-4" onClick={onBack}>
          &larr; Back to My Tickets
        </button>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="zg-card p-5 text-center my-4" style={{ maxWidth: 720, margin: "0 auto" }}>
        <div className="fs-1 text-danger mb-3">⚠️</div>
        <h3 className="fw-bold text-dark mb-2">Ticket Not Found</h3>
        <p className="text-muted mb-4">{error || "Unable to locate the requested ticket."}</p>
        <button type="button" className="btn btn-zg-primary px-4" onClick={onBack}>
          &larr; Back to My Tickets
        </button>
      </div>
    );
  }

  const activeAttachments = ticket.attachments?.filter((a) => !a.isRemoved) || [];
  const removedAttachments = ticket.attachments?.filter((a) => a.isRemoved) || [];

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto" }}>
      {/* Breadcrumb & Navigation */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item">
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none text-success fw-semibold"
                onClick={onBack}
              >
                My Tickets
              </button>
            </li>
            <li className="breadcrumb-item active text-muted" aria-current="page">
              Ticket Details
            </li>
          </ol>
        </nav>
        <button type="button" className="btn btn-sm btn-zg-outline" onClick={onBack}>
          &larr; Back to My Tickets
        </button>
      </div>

      {/* Requester Resolution Callout Banner */}
      {ticket.requesterResolved && (
        <div
          className="alert alert-success d-flex align-items-center mb-3 shadow-sm border-0"
          style={{ backgroundColor: "#E8F5E9", color: "#2E7D32" }}
        >
          <span className="me-2 fs-5">✓</span>
          <div>
            <strong>You indicated this problem appears resolved.</strong>
            <span className="ms-2 small text-muted">
              IT staff has been notified to verify and formally close the ticket.
            </span>
          </div>
        </div>
      )}

      {/* Ticket Header & Read-Only Metadata Card */}
      <div className="zg-card p-4 mb-4 shadow-sm">
        <div className="d-flex flex-wrap align-items-center justify-content-between border-bottom pb-3 mb-4 gap-2">
          <div>
            <span className="small text-muted text-uppercase fw-semibold">Support Ticket</span>
            <h2 className="h4 fw-bold text-dark mb-0">{ticket.ticketNumber}</h2>
          </div>
          <div className="d-flex align-items-center gap-2">
            {ticket.requesterResolved ? (
              <span className="badge bg-success text-white px-2 py-1 small">
                ✓ Marked as Resolved
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={() => setShowResolveModal(true)}
                disabled={isResolving}
              >
                {isResolving ? "Updating..." : "Problem Appears Resolved"}
              </button>
            )}
            <span className={getStatusBadgeClass(ticket.currentStatus)}>{ticket.currentStatus}</span>
            <span className={getPriorityBadgeClass(ticket.requestedPriority)}>
              {ticket.requestedPriority} Priority
            </span>
          </div>
        </div>

        {/* Read-Only 4-Column Metadata Grid */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Ticket Number</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm fw-semibold"
              value={ticket.ticketNumber}
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Ticket Date</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm"
              value={formatDate(ticket.createdAt)}
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Category</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm"
              value={typeof ticket.category === "object" ? ticket.category?.name : ticket.category || "Unassigned"}
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Related System</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm"
              value={typeof ticket.relatedSystem === "object" ? ticket.relatedSystem?.name : ticket.relatedSystem || "None"}
            />
          </div>

          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Requester</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm"
              value={ticket.requester ? `${ticket.requester.name} (${ticket.requester.department})` : currentRequester.name}
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Requested Priority</label>
            <div>
              <span className={getPriorityBadgeClass(ticket.requestedPriority)}>
                {ticket.requestedPriority}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">IT Priority</label>
            <div>
              <span className="badge bg-light text-muted border">Unassigned</span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="zg-label small text-muted mb-1">Ticket Owner</label>
            <input
              type="text"
              readOnly
              className="form-control zg-input-readonly form-control-sm"
              value="Unassigned"
            />
          </div>
        </div>

        {/* Summary */}
        <div className="mb-3">
          <label className="zg-label small text-muted mb-1">Summary</label>
          <div className="p-2 bg-light border rounded fw-bold text-dark">{ticket.summary}</div>
        </div>

        {/* Description */}
        <div className="mb-3">
          <label className="zg-label small text-muted mb-1">Description</label>
          <div
            className="p-3 bg-light border rounded text-dark"
            style={{ whiteSpace: "pre-wrap", minHeight: 90 }}
          >
            {ticket.description}
          </div>
        </div>

        {/* Resolution Summary */}
        <div>
          <label className="zg-label small text-muted mb-1">Resolution Summary</label>
          <div className="p-2 bg-light border rounded text-muted fst-italic small">
            No resolution summary available yet
          </div>
        </div>
      </div>

      {/* Actions Taken Section (Lab 4 Sprint - Read-Only for Requester) */}
      <ActionsTakenSection
        ticketId={ticket.id}
        initialActions={ticket.actionsTaken}
        canManage={false}
      />

      {/* Tabs Bar */}
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === "attachments" ? "active text-success border-bottom-0" : "text-muted"}`}
            type="button"
            onClick={() => setActiveTab("attachments")}
          >
            📎 Attachments ({activeAttachments.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === "comments" ? "active text-success border-bottom-0" : "text-muted"}`}
            type="button"
            onClick={() => setActiveTab("comments")}
          >
            💬 Public Comments ({ticket.publicComments?.length || 0})
          </button>
        </li>
      </ul>

      {/* Attachments Section */}
      {activeTab === "attachments" && (
      <div className="zg-card p-4 shadow-sm mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
          <h3 className="h5 fw-bold text-dark mb-0">Attached Files</h3>
          {activeAttachments.length < 5 ? (
            <div>
              <label
                htmlFor="ticket-file-upload"
                className={`btn btn-sm btn-zg-outline ${isUploading ? "disabled" : ""}`}
                style={{ cursor: "pointer" }}
              >
                {isUploading ? "Uploading..." : "+ Add Attachment"}
              </label>
              <input
                id="ticket-file-upload"
                type="file"
                className="d-none"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
            </div>
          ) : (
            <span className="badge bg-light text-muted border small">
              Maximum 5 active attachments reached
            </span>
          )}
        </div>

        {uploadError && (
          <div className="alert alert-danger py-2 px-3 small mb-3">{uploadError}</div>
        )}

        {/* Active Attachments List */}
        {activeAttachments.length === 0 ? (
          <p className="text-muted small mb-0 py-2 fst-italic">
            No active attachments associated with this ticket.
          </p>
        ) : (
          <div className="list-group mb-4">
            {activeAttachments.map((att) => (
              <div
                key={att.id}
                className="list-group-item d-flex flex-wrap align-items-center justify-content-between p-3 border rounded mb-2 gap-2"
              >
                <div className="d-flex align-items-center gap-3">
                  <span className="fs-4">
                    {att.mimeType.includes("pdf") ? "📄" : "🖼️"}
                  </span>
                  <div>
                    <div className="fw-semibold text-dark">{att.originalName}</div>
                    <div className="small text-muted">
                      {formatFileSize(att.sizeBytes)} &bull; Uploaded {formatDate(att.createdAt)}
                    </div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <a
                    href={getAttachmentDownloadUrl(att.id, currentRequester.id)}
                    download={att.originalName}
                    className="btn btn-sm btn-zg-outline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    ⬇ Download
                  </a>
                  <button
                    type="button"
                    className="btn btn-sm btn-zg-destructive"
                    onClick={() => openRemovalModal(att)}
                  >
                    🗑 Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Removed Attachments Audit Section */}
        {removedAttachments.length > 0 && (
          <div className="mt-4 pt-3 border-top">
            <h4 className="h6 fw-bold text-muted mb-3 text-uppercase">
              Removed Attachments Audit History ({removedAttachments.length})
            </h4>
            <div className="list-group">
              {removedAttachments.map((att) => (
                <div
                  key={att.id}
                  className="list-group-item bg-light p-3 border rounded mb-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
                >
                  <div>
                    <div className="text-decoration-line-through text-muted fw-semibold">
                      {att.originalName}
                    </div>
                    <div className="small text-secondary mt-1">
                      Removed on {formatDate(att.removedAt)} by Requester &mdash; Reason:{" "}
                      <span className="text-dark fst-italic fw-medium">
                        &quot;{att.removalReason}&quot;
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="btn btn-sm btn-outline-secondary opacity-50"
                    title="Removed attachments cannot be downloaded"
                  >
                    Download Unavailable
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Public Comments Section */}
      {activeTab === "comments" && (
        <div className="zg-card p-4 shadow-sm mb-4">
          <h3 className="h5 fw-bold text-dark mb-3">
            Public Comments ({ticket.publicComments?.length || 0})
          </h3>
          <div className="mb-4">
            {ticket.publicComments && ticket.publicComments.length > 0 ? (
              ticket.publicComments.map((cmt) => (
                <div key={cmt.id} className="zg-public-comment p-3 mb-3">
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

          {/* New Public Comment Form */}
          <form onSubmit={handlePostComment}>
            <div className="mb-2">
              <label htmlFor="requester-comment-input" className="zg-label small">
                Add a Comment
              </label>
              <textarea
                id="requester-comment-input"
                rows={3}
                className={`form-control zg-input ${commentError ? "is-invalid" : ""}`}
                placeholder="Reply to IT staff or provide additional details..."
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

      {/* Problem Appears Resolved Confirmation Modal */}
      {showResolveModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-success">Problem Appears Resolved</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowResolveModal(false)}
                  disabled={isResolving}
                ></button>
              </div>
              <div className="modal-body">
                <p className="text-dark mb-2">
                  Are you satisfied that the issue described in this ticket has been addressed?
                </p>
                <p className="small text-muted mb-0">
                  This will signal to IT staff that you consider the problem resolved. IT staff will verify and formally update the ticket status.
                </p>
                {resolveError && (
                  <div className="alert alert-danger py-2 px-3 small mt-3 mb-0">{resolveError}</div>
                )}
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-zg-outline"
                  onClick={() => setShowResolveModal(false)}
                  disabled={isResolving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-zg-primary"
                  onClick={handleConfirmResolve}
                  disabled={isResolving}
                >
                  {isResolving ? "Updating..." : "Yes, Problem Appears Resolved"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Soft-Removal Confirmation Modal */}
      {removalTarget && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-danger">Remove Attachment</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={closeRemovalModal}
                  disabled={isRemoving}
                ></button>
              </div>
              <div className="modal-body">
                <p className="text-dark mb-2">
                  Are you sure you want to remove{" "}
                  <strong>{removalTarget.originalName}</strong>?
                </p>
                <p className="small text-muted mb-3">
                  This action performs a permanent soft-removal. The file will no longer be downloadable,
                  and your removal reason will be preserved in the audit log.
                </p>

                <div className="mb-3">
                  <label htmlFor="removalReason" className="zg-label">
                    Reason for Removal <span className="zg-required">*</span>
                  </label>
                  <textarea
                    id="removalReason"
                    className={`form-control zg-input ${removalReasonError ? "is-invalid" : ""}`}
                    rows={3}
                    placeholder="Provide a mandatory reason (3 to 255 characters)..."
                    value={removalReason}
                    onChange={(e) => {
                      setRemovalReason(e.target.value);
                      if (removalReasonError) setRemovalReasonError(null);
                    }}
                    disabled={isRemoving}
                  />
                  {removalReasonError && (
                    <div className="zg-error-feedback">{removalReasonError}</div>
                  )}
                </div>

                {removeError && (
                  <div className="alert alert-danger py-2 px-3 small">{removeError}</div>
                )}
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-zg-outline"
                  onClick={closeRemovalModal}
                  disabled={isRemoving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-zg-destructive"
                  onClick={handleConfirmRemoval}
                  disabled={isRemoving}
                >
                  {isRemoving ? "Removing..." : "Confirm Removal"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
