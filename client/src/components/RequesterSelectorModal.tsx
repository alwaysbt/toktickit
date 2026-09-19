import React, { useState, useEffect } from "react";
import { useRequester } from "../context/RequesterContext";
import type { RequesterUser } from "../types";

export const RequesterSelectorModal: React.FC = () => {
  const {
    currentRequester,
    setCurrentRequester,
    requesters,
    loading,
    error,
    refreshRequesters,
    isSelectorOpen,
    closeSelector,
  } = useRequester();

  const [selectedId, setSelectedId] = useState<number | "">("");

  useEffect(() => {
    if (currentRequester) {
      setSelectedId(currentRequester.id);
    } else if (requesters.length > 0) {
      setSelectedId(requesters[0].id);
    }
  }, [currentRequester, requesters]);

  if (import.meta.env.MODE !== "test" || (!isSelectorOpen && currentRequester)) {
    return null;
  }

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedId === "") return;
    const found = requesters.find((u) => u.id === Number(selectedId));
    if (found) {
      setCurrentRequester(found);
      closeSelector();
    }
  };

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: "rgba(28, 45, 36, 0.65)" }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 520 }}>
        <div className="modal-content zg-card border-0 shadow-lg p-3">
          <div className="modal-header border-0 pb-0">
            <div className="w-100 text-center">
              <div
                className="d-inline-flex align-items-center justify-content-center bg-light rounded-circle mb-3"
                style={{ width: 56, height: 56 }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#006B3C"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <h4 className="modal-title fw-bold text-dark mb-1">
                Select Development Requester
              </h4>
              <p className="text-muted" style={{ fontSize: "0.875rem" }}>
                Choose a development requester to simulate the current requester context for Lab 2.
                This is for testing only and is not a login screen.
              </p>
            </div>
          </div>

          <div className="modal-body pt-2">
            {loading && (
              <div className="text-center py-4">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading requesters...</span>
                </div>
                <p className="text-muted mt-2 mb-0" style={{ fontSize: "0.875rem" }}>
                  Loading active requesters from database...
                </p>
              </div>
            )}

            {error && !loading && (
              <div className="alert alert-danger mb-3" role="alert">
                <div className="fw-semibold">API Connection Error</div>
                <div style={{ fontSize: "0.875rem" }}>{error}</div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger mt-2"
                  onClick={refreshRequesters}
                >
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && requesters.length === 0 && (
              <div className="alert alert-warning mb-3" role="alert">
                No active development requesters found in database. Please run the database seed script.
              </div>
            )}

            {!loading && !error && requesters.length > 0 && (
              <form onSubmit={handleContinue}>
                <div className="mb-3">
                  <label htmlFor="requesterSelect" className="zg-label">
                    Development Requester <span className="zg-required">*</span>
                  </label>
                  <select
                    id="requesterSelect"
                    className="form-select zg-input"
                    value={selectedId}
                    onChange={(e) => setSelectedId(Number(e.target.value))}
                    required
                  >
                    {requesters.map((user: RequesterUser) => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.department} — {user.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className="p-2 mb-3 rounded"
                  style={{ backgroundColor: "#EAF6EF", border: "1px solid #DDE5E0", fontSize: "0.8125rem" }}
                >
                  <span className="fw-semibold text-success me-1">ℹ️ Note:</span>
                  Only active development requesters are shown. Inactive accounts are excluded.
                </div>

                <div
                  className="p-3 mb-4 rounded"
                  style={{ backgroundColor: "#F1F5F3", border: "1px solid #DDE5E0" }}
                >
                  <div className="fw-semibold" style={{ fontSize: "0.85rem", color: "#1C2D24" }}>
                    🛡️ Authentication coming in Lab 3
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.775rem" }}>
                    In Lab 3, this selection will be replaced with secure authentication so you can access the system with your own credentials.
                  </div>
                </div>

                <div className="d-flex justify-content-end gap-2">
                  {currentRequester && (
                    <button
                      type="button"
                      className="btn btn-zg-outline px-3"
                      onClick={closeSelector}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-zg-primary px-4"
                    disabled={selectedId === ""}
                  >
                    Continue &rarr;
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
