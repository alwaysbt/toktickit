import React, { useState, useEffect, useCallback } from "react";
import { fetchActionsTaken, createActionTaken, updateActionTaken } from "../api";
import type { ActionTaken, CreateActionTakenPayload } from "../types";

interface ActionsTakenSectionProps {
  ticketId: number;
  initialActions?: ActionTaken[];
  canManage: boolean; // true for IT_STAFF and ADMINISTRATOR, false for REQUESTER
  currentUser?: {
    id: number;
    fullName: string;
    role: string;
  } | null;
  onActionsUpdated?: (actions: ActionTaken[]) => void;
}

export const ActionsTakenSection: React.FC<ActionsTakenSectionProps> = ({
  ticketId,
  initialActions,
  canManage,
  currentUser,
  onActionsUpdated,
}) => {
  const [actions, setActions] = useState<ActionTaken[]>(initialActions || []);
  const [loading, setLoading] = useState<boolean>(!initialActions);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingAction, setEditingAction] = useState<ActionTaken | null>(null);

  // Form Fields
  const [actionDescription, setActionDescription] = useState<string>("");
  const [result, setResult] = useState<string>("");
  const [followUpRequired, setFollowUpRequired] = useState<boolean>(false);
  const [followUpNote, setFollowUpNote] = useState<string>("");
  const [attachmentNotes, setAttachmentNotes] = useState<string>("");

  // Validation & Submission
  const [fieldErrors, setFieldErrors] = useState<{
    description?: string;
    result?: string;
    followUpNote?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchActionsTaken(ticketId);
      setActions(data);
      if (onActionsUpdated) {
        onActionsUpdated(data);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load actions taken";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [ticketId, onActionsUpdated]);

  useEffect(() => {
    if (initialActions) {
      setActions(initialActions);
    } else {
      loadActions();
    }
  }, [initialActions, loadActions]);

  const openCreateModal = () => {
    setEditingAction(null);
    setActionDescription("");
    setResult("");
    setFollowUpRequired(false);
    setFollowUpNote("");
    setAttachmentNotes("");
    setFieldErrors({});
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (action: ActionTaken) => {
    setEditingAction(action);
    setActionDescription(action.actionDescription);
    setResult(action.result);
    setFollowUpRequired(action.followUpRequired);
    setFollowUpNote(action.followUpNote || "");
    setAttachmentNotes(action.attachmentNotes || "");
    setFieldErrors({});
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (!isSubmitting) {
      setIsModalOpen(false);
      setEditingAction(null);
      setFieldErrors({});
      setSubmitError(null);
    }
  };

  const validateForm = (): boolean => {
    const errors: { description?: string; result?: string; followUpNote?: string } = {};

    const descTrimmed = actionDescription.trim();
    if (!descTrimmed) {
      errors.description = "Action description is required.";
    } else if (descTrimmed.length < 5) {
      errors.description = "Action description must be at least 5 characters.";
    } else if (descTrimmed.length > 2000) {
      errors.description = "Action description cannot exceed 2000 characters.";
    }

    const resTrimmed = result.trim();
    if (!resTrimmed) {
      errors.result = "Action result is required.";
    } else if (resTrimmed.length < 3) {
      errors.result = "Action result must be at least 3 characters.";
    } else if (resTrimmed.length > 1000) {
      errors.result = "Action result cannot exceed 1000 characters.";
    }

    if (followUpRequired) {
      const noteTrimmed = followUpNote.trim();
      if (!noteTrimmed) {
        errors.followUpNote = "A follow-up note is required when follow-up is needed.";
      } else if (noteTrimmed.length < 3) {
        errors.followUpNote = "Follow-up note must be at least 3 characters.";
      } else if (noteTrimmed.length > 1000) {
        errors.followUpNote = "Follow-up note cannot exceed 1000 characters.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const payload: CreateActionTakenPayload = {
      actionDescription: actionDescription.trim(),
      result: result.trim(),
      followUpRequired,
      followUpNote: followUpRequired ? followUpNote.trim() : null,
      attachmentNotes: attachmentNotes.trim() ? attachmentNotes.trim() : null,
    };

    try {
      if (editingAction) {
        const updated = await updateActionTaken(ticketId, editingAction.id, payload);
        const updatedList = actions.map((a) => (a.id === updated.id ? updated : a));
        setActions(updatedList);
        if (onActionsUpdated) onActionsUpdated(updatedList);
      } else {
        const created = await createActionTaken(ticketId, payload);
        const updatedList = [...actions, created];
        setActions(updatedList);
        if (onActionsUpdated) onActionsUpdated(updatedList);
      }
      setIsModalOpen(false);
      setEditingAction(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save action taken";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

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

  const canEditAction = (action: ActionTaken): boolean => {
    if (!canManage || !currentUser) return false;
    if (currentUser.role === "ADMINISTRATOR") return true;
    return action.performedById === currentUser.id;
  };

  return (
    <div className="zg-card p-4 shadow-sm mb-4" data-testid="actions-taken-section">
      {/* Section Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3 gap-2">
        <div className="d-flex align-items-center gap-2">
          <h3 className="h5 fw-bold text-dark mb-0">Actions Taken</h3>
          <span className="badge bg-light text-success border fw-bold" data-testid="actions-count-badge">
            {actions.length}
          </span>
          {!canManage && (
            <span className="text-muted small fst-italic ms-2">
              (Work log recorded by IT operations)
            </span>
          )}
        </div>

        {canManage && (
          <button
            type="button"
            className="btn btn-sm btn-zg-primary d-inline-flex align-items-center gap-1"
            onClick={openCreateModal}
            data-testid="add-action-taken-button"
            style={{ minHeight: 38 }}
          >
            <span>+</span>
            <span>Add Action Taken</span>
          </button>
        )}
      </div>

      {/* Loading & Errors */}
      {loading && (
        <div className="text-center py-3 text-muted small">
          <div className="spinner-border spinner-border-sm text-success me-2" role="status" />
          Loading actions taken...
        </div>
      )}

      {error && <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>}

      {/* Empty State */}
      {!loading && !error && actions.length === 0 && (
        <div className="p-4 text-center text-muted bg-light border rounded small" data-testid="actions-empty-state">
          <div className="fs-4 mb-1">🛠️</div>
          <div className="fw-semibold">No actions have been recorded on this ticket yet.</div>
          {canManage && (
            <div className="mt-1">
              Click &quot;Add Action Taken&quot; above to log diagnostic or repair work.
            </div>
          )}
        </div>
      )}

      {/* Desktop Table View (>= 768px) */}
      {!loading && actions.length > 0 && (
        <div className="d-none d-md-block table-responsive" data-testid="actions-desktop-table">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr className="small text-muted text-uppercase">
                <th style={{ width: "16%" }}>Date / Time</th>
                <th style={{ width: "16%" }}>Performed By</th>
                <th style={{ width: "26%" }}>Description</th>
                <th style={{ width: "20%" }}>Result</th>
                <th style={{ width: "12%" }}>Follow-Up</th>
                <th style={{ width: "10%" }} className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((act) => (
                <tr key={act.id} data-testid={`action-row-${act.id}`}>
                  <td className="small text-nowrap fw-semibold text-secondary">
                    {formatDate(act.actionDateTime || act.createdAt)}
                  </td>
                  <td>
                    <div className="fw-bold small text-dark">{act.performedBy?.fullName || "IT Staff"}</div>
                    <span className="badge bg-light text-muted border small" style={{ fontSize: "0.7rem" }}>
                      {act.performedBy?.role === "ADMINISTRATOR" ? "Admin" : "IT Staff"}
                    </span>
                  </td>
                  <td>
                    <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                      {act.actionDescription}
                    </div>
                    {act.attachmentNotes && (
                      <div className="small text-muted mt-1 fst-italic">
                        📎 Ref: {act.attachmentNotes}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                      {act.result}
                    </div>
                  </td>
                  <td>
                    {act.followUpRequired ? (
                      <div>
                        <span className="badge bg-warning text-dark border small" data-testid="follow-up-badge">
                          ⚠️ Follow-up
                        </span>
                        {act.followUpNote && (
                          <div className="small text-dark mt-1 fst-italic" style={{ fontSize: "0.75rem" }}>
                            {act.followUpNote}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="badge bg-light text-muted border small">None</span>
                    )}
                  </td>
                  <td className="text-end">
                    {canEditAction(act) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-zg-outline px-2 py-1"
                        onClick={() => openEditModal(act)}
                        data-testid={`edit-action-btn-${act.id}`}
                        title="Edit Action Taken"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile Cards View (< 768px) */}
      {!loading && actions.length > 0 && (
        <div className="d-md-none d-flex flex-column gap-3" data-testid="actions-mobile-cards">
          {actions.map((act) => (
            <div
              key={act.id}
              className="p-3 border rounded bg-white shadow-sm"
              data-testid={`action-card-${act.id}`}
            >
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <div className="fw-bold text-dark">{act.performedBy?.fullName || "IT Staff"}</div>
                  <div className="small text-muted">{formatDate(act.actionDateTime || act.createdAt)}</div>
                </div>
                {act.followUpRequired ? (
                  <span className="badge bg-warning text-dark border small">⚠️ Follow-up</span>
                ) : (
                  <span className="badge bg-light text-muted border small">Completed</span>
                )}
              </div>

              <div className="mb-2">
                <div className="zg-label small text-muted mb-0">Action Description</div>
                <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                  {act.actionDescription}
                </div>
              </div>

              <div className="mb-2">
                <div className="zg-label small text-muted mb-0">Result</div>
                <div className="text-dark small" style={{ whiteSpace: "pre-wrap" }}>
                  {act.result}
                </div>
              </div>

              {act.followUpRequired && act.followUpNote && (
                <div className="p-2 mb-2 bg-light border rounded small">
                  <div className="fw-semibold text-warning mb-0">Next Steps:</div>
                  <div className="text-dark">{act.followUpNote}</div>
                </div>
              )}

              {act.attachmentNotes && (
                <div className="small text-muted mb-2 fst-italic">
                  📎 Attachment: {act.attachmentNotes}
                </div>
              )}

              {canEditAction(act) && (
                <div className="d-flex justify-content-end mt-2 pt-2 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-zg-outline w-100"
                    style={{ minHeight: 44 }}
                    onClick={() => openEditModal(act)}
                  >
                    Edit Action Taken
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          data-testid="action-taken-modal"
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
            <div className="modal-content zg-card border-0 shadow">
              <div className="modal-header border-bottom py-3">
                <h5 className="modal-title fw-bold text-dark">
                  {editingAction ? "Edit Action Taken" : "Record Action Taken"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={closeModal}
                  disabled={isSubmitting}
                />
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {submitError && (
                    <div className="alert alert-danger py-2 px-3 small mb-3">{submitError}</div>
                  )}

                  {/* Performed By & Date/Time (Read-Only) */}
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-sm-6">
                      <label className="zg-label">Performed By</label>
                      <input
                        type="text"
                        readOnly
                        className="form-control zg-input-readonly"
                        value={
                          editingAction
                            ? `${editingAction.performedBy?.fullName} (${editingAction.performedBy?.role})`
                            : currentUser
                            ? `${currentUser.fullName} (${currentUser.role})`
                            : "Authenticated Staff"
                        }
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="zg-label">Action Date / Time</label>
                      <input
                        type="text"
                        readOnly
                        className="form-control zg-input-readonly"
                        value={formatDate(
                          editingAction ? editingAction.actionDateTime : new Date().toISOString()
                        )}
                      />
                    </div>
                  </div>

                  {/* Action Description */}
                  <div className="mb-3">
                    <label htmlFor="action-desc-input" className="zg-label">
                      Action Description <span className="zg-required">*</span>
                    </label>
                    <textarea
                      id="action-desc-input"
                      rows={3}
                      className={`form-control zg-input ${fieldErrors.description ? "is-invalid" : ""}`}
                      placeholder="Describe diagnostic steps, repairs, or configuration changes performed..."
                      value={actionDescription}
                      onChange={(e) => {
                        setActionDescription(e.target.value);
                        if (fieldErrors.description) {
                          setFieldErrors((prev) => ({ ...prev, description: undefined }));
                        }
                      }}
                      disabled={isSubmitting}
                      data-testid="action-description-input"
                    />
                    {fieldErrors.description && (
                      <div className="zg-error-feedback" data-testid="desc-error">
                        {fieldErrors.description}
                      </div>
                    )}
                  </div>

                  {/* Result */}
                  <div className="mb-3">
                    <label htmlFor="action-result-input" className="zg-label">
                      Result / Outcome <span className="zg-required">*</span>
                    </label>
                    <textarea
                      id="action-result-input"
                      rows={2}
                      className={`form-control zg-input ${fieldErrors.result ? "is-invalid" : ""}`}
                      placeholder="Describe the immediate outcome or system state..."
                      value={result}
                      onChange={(e) => {
                        setResult(e.target.value);
                        if (fieldErrors.result) {
                          setFieldErrors((prev) => ({ ...prev, result: undefined }));
                        }
                      }}
                      disabled={isSubmitting}
                      data-testid="action-result-input"
                    />
                    {fieldErrors.result && (
                      <div className="zg-error-feedback" data-testid="result-error">
                        {fieldErrors.result}
                      </div>
                    )}
                  </div>

                  {/* Follow-Up Required Checkbox */}
                  <div className="form-check form-switch mb-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      role="switch"
                      id="follow-up-switch"
                      checked={followUpRequired}
                      onChange={(e) => {
                        setFollowUpRequired(e.target.checked);
                        if (!e.target.checked && fieldErrors.followUpNote) {
                          setFieldErrors((prev) => ({ ...prev, followUpNote: undefined }));
                        }
                      }}
                      disabled={isSubmitting}
                      data-testid="follow-up-switch"
                    />
                    <label className="form-check-label fw-semibold text-dark ms-1" htmlFor="follow-up-switch">
                      Follow-Up Required
                    </label>
                  </div>

                  {/* Follow-Up Note (Conditionally Visible / Mandatory) */}
                  {followUpRequired && (
                    <div className="mb-3 p-3 bg-light border rounded" data-testid="follow-up-note-wrapper">
                      <label htmlFor="follow-up-note-input" className="zg-label">
                        Follow-Up Note <span className="zg-required">*</span>
                      </label>
                      <textarea
                        id="follow-up-note-input"
                        rows={2}
                        className={`form-control zg-input ${fieldErrors.followUpNote ? "is-invalid" : ""}`}
                        placeholder="Specify next steps, schedule date, or user verification required..."
                        value={followUpNote}
                        onChange={(e) => {
                          setFollowUpNote(e.target.value);
                          if (fieldErrors.followUpNote) {
                            setFieldErrors((prev) => ({ ...prev, followUpNote: undefined }));
                          }
                        }}
                        disabled={isSubmitting}
                        data-testid="follow-up-note-input"
                      />
                      {fieldErrors.followUpNote && (
                        <div className="zg-error-feedback" data-testid="follow-up-error">
                          {fieldErrors.followUpNote}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attachment Notes */}
                  <div className="mb-1">
                    <label htmlFor="attachment-notes-input" className="zg-label">
                      Attachment Notes <span className="text-muted small fw-normal">(Optional)</span>
                    </label>
                    <input
                      id="attachment-notes-input"
                      type="text"
                      className="form-control zg-input"
                      placeholder="e.g., see battery_diagnostic_report.pdf in ticket attachments"
                      value={attachmentNotes}
                      onChange={(e) => setAttachmentNotes(e.target.value)}
                      disabled={isSubmitting}
                      data-testid="attachment-notes-input"
                    />
                    <div className="small text-muted mt-1" style={{ fontSize: "0.75rem" }}>
                      Reference an attached diagnostic screenshot, report, or log file.
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-3">
                  <button
                    type="button"
                    className="btn btn-zg-outline px-4"
                    onClick={closeModal}
                    disabled={isSubmitting}
                    style={{ minHeight: 44 }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-zg-primary px-4"
                    disabled={isSubmitting}
                    data-testid="save-action-button"
                    style={{ minHeight: 44 }}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Saving Action...
                      </>
                    ) : (
                      "Save Action"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
