import React, { useState, useEffect } from "react";
import { useRequester } from "../context/RequesterContext";
import { fetchCategories, fetchRelatedSystems, createTicket } from "../api";
import type { Category, RelatedSystem, Priority, Ticket } from "../types";

interface CreateTicketFormProps {
  onSuccess?: (ticket: Ticket) => void;
  onCancel?: () => void;
}

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_FILES = 5;

export const CreateTicketForm: React.FC<CreateTicketFormProps> = ({ onSuccess, onCancel }) => {
  const { currentRequester, openSelector } = useRequester();

  // Reference Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [relatedSystems, setRelatedSystems] = useState<RelatedSystem[]>([]);
  const [loadingRefs, setLoadingRefs] = useState<boolean>(true);

  // Form Field State
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [relatedSystemId, setRelatedSystemId] = useState<number | "">("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [summary, setSummary] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);

  // Validation & Submission State
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);

  useEffect(() => {
    async function loadReferenceData() {
      setLoadingRefs(true);
      try {
        const [cats, sys] = await Promise.all([
          fetchCategories(),
          fetchRelatedSystems(),
        ]);
        setCategories(cats);
        setRelatedSystems(sys);
        if (cats.length > 0) setCategoryId(cats[0].id);
        if (sys.length > 0) setRelatedSystemId(sys[0].id);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load reference data";
        setApiError(msg);
      } finally {
        setLoadingRefs(false);
      }
    }
    loadReferenceData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);
    const newErrors: Record<string, string> = { ...fieldErrors };
    delete newErrors.files;

    if (files.length + selected.length > MAX_FILES) {
      newErrors.files = `You can only attach up to ${MAX_FILES} files per ticket.`;
      setFieldErrors(newErrors);
      return;
    }

    const validFiles: File[] = [];
    for (const file of selected) {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        newErrors.files = `File "${file.name}" is not supported. Allowed formats: JPG, PNG, WEBP, PDF.`;
        setFieldErrors(newErrors);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        newErrors.files = `File "${file.name}" exceeds the 5 MB size limit.`;
        setFieldErrors(newErrors);
        return;
      }
      validFiles.push(file);
    }

    setFiles((prev) => [...prev, ...validFiles]);
    setFieldErrors(newErrors);
    e.target.value = ""; // Reset input so same file can be selected again if needed
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!categoryId) {
      errors.categoryId = "Please select a Category";
    }

    if (!relatedSystemId) {
      errors.relatedSystemId = "Please select a Related System";
    }

    const trimmedSummary = summary.trim();
    if (!trimmedSummary) {
      errors.summary = "Ticket Summary is required";
    } else if (trimmedSummary.length < 5) {
      errors.summary = "Summary must be at least 5 characters";
    } else if (trimmedSummary.length > 120) {
      errors.summary = "Summary cannot exceed 120 characters";
    }

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      errors.description = "Description is required";
    } else if (trimmedDesc.length < 10) {
      errors.description = "Description must be at least 10 characters";
    } else if (trimmedDesc.length > 2000) {
      errors.description = "Description cannot exceed 2000 characters";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!currentRequester) {
      openSelector();
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("requesterId", String(currentRequester.id));
      formData.append("categoryId", String(categoryId));
      formData.append("relatedSystemId", String(relatedSystemId));
      formData.append("requestedPriority", priority);
      formData.append("summary", summary.trim());
      formData.append("description", description.trim());

      files.forEach((file) => {
        formData.append("files", file);
      });

      const ticket = await createTicket(formData);
      setCreatedTicket(ticket);
      if (onSuccess) onSuccess(ticket);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create ticket";
      setApiError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setCreatedTicket(null);
    setSummary("");
    setDescription("");
    setFiles([]);
    setPriority("MEDIUM");
    setFieldErrors({});
    setApiError(null);
  };

  // Success Confirmation Card
  if (createdTicket) {
    return (
      <div className="zg-card p-4 text-center my-4" style={{ maxWidth: 680, margin: "0 auto" }}>
        <div className="py-4">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
            style={{ width: 64, height: 64, backgroundColor: "#EAF6EF" }}
          >
            <span style={{ fontSize: "2rem" }}>✅</span>
          </div>
          <h3 className="fw-bold text-success mb-2">Ticket Submitted Successfully!</h3>
          <p className="text-muted mb-4">
            Your support request has been logged and assigned an official tracking number.
          </p>

          <div
            className="p-3 mb-4 rounded text-start"
            style={{ backgroundColor: "#F5F7F6", border: "1px solid #DDE5E0" }}
          >
            <div className="row g-2">
              <div className="col-sm-4 text-muted small">Official Ticket No:</div>
              <div className="col-sm-8 fw-bold text-success fs-5">{createdTicket.ticketNumber}</div>

              <div className="col-sm-4 text-muted small">Summary:</div>
              <div className="col-sm-8 fw-semibold text-dark">{createdTicket.summary}</div>

              <div className="col-sm-4 text-muted small">Status:</div>
              <div className="col-sm-8">
                <span className="zg-badge-new">{createdTicket.currentStatus}</span>
              </div>

              <div className="col-sm-4 text-muted small">Priority:</div>
              <div className="col-sm-8">
                <span className={`badge zg-badge-${createdTicket.requestedPriority.toLowerCase()}`}>
                  {createdTicket.requestedPriority}
                </span>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-center gap-3">
            <button
              type="button"
              className="btn btn-zg-outline px-4"
              onClick={handleReset}
            >
              + Create Another Ticket
            </button>
            {onCancel && (
              <button
                type="button"
                className="btn btn-zg-primary px-4"
                onClick={onCancel}
              >
                Go to My Tickets &rarr;
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="zg-card p-4 shadow-sm" style={{ maxWidth: 860, margin: "0 auto" }}>
      <div className="border-bottom pb-3 mb-4">
        <h2 className="h4 text-dark fw-bold mb-1">Create IT Support Ticket</h2>
        <p className="text-muted small mb-0">
          Fill out the form below to request assistance from KMUTT IT Support Desk.
        </p>
      </div>

      {apiError && (
        <div className="alert alert-danger mb-4" role="alert">
          <strong>Submission Error:</strong> {apiError}
          <div className="small text-muted mt-1">Your entered form details have been preserved.</div>
        </div>
      )}

      {loadingRefs ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading form options...</span>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {/* Read-Only System Values */}
          <div className="row g-3 mb-4 p-3 rounded" style={{ backgroundColor: "#F1F5F3", border: "1px solid #DDE5E0" }}>
            <div className="col-md-6">
              <label className="zg-label">Ticket Number</label>
              <input
                type="text"
                className="form-control zg-input zg-input-readonly"
                value="[Auto-generated on save]"
                disabled
                readOnly
              />
            </div>
            <div className="col-md-6">
              <label className="zg-label">Requester</label>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control zg-input zg-input-readonly"
                  value={currentRequester ? `${currentRequester.name} (${currentRequester.department})` : "No requester selected"}
                  disabled
                  readOnly
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={openSelector}
                >
                  Change
                </button>
              </div>
            </div>
          </div>

          {/* Classification: Category, Related System, Priority */}
          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label htmlFor="categorySelect" className="zg-label">
                Category <span className="zg-required">*</span>
              </label>
              <select
                id="categorySelect"
                className={`form-select zg-input ${fieldErrors.categoryId ? "is-invalid" : ""}`}
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId && (
                <div className="zg-error-feedback">{fieldErrors.categoryId}</div>
              )}
            </div>

            <div className="col-md-4">
              <label htmlFor="systemSelect" className="zg-label">
                Related System <span className="zg-required">*</span>
              </label>
              <select
                id="systemSelect"
                className={`form-select zg-input ${fieldErrors.relatedSystemId ? "is-invalid" : ""}`}
                value={relatedSystemId}
                onChange={(e) => setRelatedSystemId(Number(e.target.value))}
                required
              >
                {relatedSystems.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {fieldErrors.relatedSystemId && (
                <div className="zg-error-feedback">{fieldErrors.relatedSystemId}</div>
              )}
            </div>

            <div className="col-md-4">
              <label htmlFor="prioritySelect" className="zg-label">
                Requested Priority <span className="zg-required">*</span>
              </label>
              <select
                id="prioritySelect"
                className="form-select zg-input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium (Default)</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          {/* Ticket Summary */}
          <div className="mb-3">
            <div className="d-flex justify-content-between">
              <label htmlFor="ticketSummary" className="zg-label">
                Ticket Summary <span className="zg-required">*</span>
              </label>
              <span className={`small ${summary.length > 120 ? "text-danger" : "text-muted"}`}>
                {summary.length} / 120
              </span>
            </div>
            <input
              id="ticketSummary"
              type="text"
              className={`form-control zg-input ${fieldErrors.summary ? "is-invalid" : ""}`}
              placeholder="e.g. Cannot connect to Campus Wi-Fi in building CB2"
              value={summary}
              maxLength={120}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
            {fieldErrors.summary && (
              <div className="zg-error-feedback">{fieldErrors.summary}</div>
            )}
          </div>

          {/* Description */}
          <div className="mb-4">
            <div className="d-flex justify-content-between">
              <label htmlFor="ticketDescription" className="zg-label">
                Detailed Description <span className="zg-required">*</span>
              </label>
              <span className="small text-muted">{description.length} / 2000</span>
            </div>
            <textarea
              id="ticketDescription"
              className={`form-control zg-input ${fieldErrors.description ? "is-invalid" : ""}`}
              rows={5}
              placeholder="Describe the problem, steps to reproduce, error messages received, and any urgent deadlines..."
              value={description}
              maxLength={2000}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            {fieldErrors.description && (
              <div className="zg-error-feedback">{fieldErrors.description}</div>
            )}
          </div>

          {/* File Attachments */}
          <div className="mb-4 p-3 rounded" style={{ backgroundColor: "#F9FAF9", border: "1px dashed #B8C7BF" }}>
            <label className="zg-label d-block mb-1">
              Supporting Attachments (Optional)
            </label>
            <p className="text-muted small mb-2">
              Attach screenshots or error logs. Allowed formats: <strong>JPG, PNG, WEBP, PDF</strong> (Max 5 MB each, up to 5 files).
            </p>

            <input
              type="file"
              id="fileInput"
              className="form-control zg-input mb-2"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={handleFileChange}
              disabled={files.length >= MAX_FILES}
            />

            {fieldErrors.files && (
              <div className="zg-error-feedback mb-2">{fieldErrors.files}</div>
            )}

            {files.length > 0 && (
              <ul className="list-group list-group-flush mt-2">
                {files.map((file, idx) => (
                  <li
                    key={idx}
                    className="list-group-item d-flex justify-content-between align-items-center bg-transparent py-1 px-0"
                  >
                    <span className="small text-truncate" style={{ maxWidth: "80%" }}>
                      📄 {file.name} ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-danger p-0"
                      onClick={() => removeFile(idx)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Form Actions */}
          <div className="d-flex justify-content-end gap-2 pt-2 border-top">
            {onCancel && (
              <button
                type="button"
                className="btn btn-zg-outline px-4"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="btn btn-zg-primary px-4 d-flex align-items-center"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  Submitting Ticket...
                </>
              ) : (
                "Submit Ticket"
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
