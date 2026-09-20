import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export function ChangePassword() {
  const { changePassword, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState("");

  // Live password policy checks
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
  const isPolicySatisfied = hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;
  const isMatch = newPassword && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError("");

    if (!currentPassword) {
      setGeneralError("Please enter your current temporary password");
      return;
    }

    if (!isPolicySatisfied) {
      setGeneralError("New password does not meet the complexity requirements below");
      return;
    }

    if (!isMatch) {
      setGeneralError("New password and confirmation do not match");
      return;
    }

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword, confirmPassword);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update password. Please check your credentials.";
      setGeneralError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{ backgroundColor: "#F5F7F6" }}
    >
      <div
        className="card shadow-sm border-0"
        style={{ width: "100%", maxWidth: "500px", borderRadius: "8px" }}
      >
        <div className="card-body p-4 p-sm-5">
          {/* Header */}
          <div className="text-center mb-4">
            <div
              className="d-inline-flex align-items-center justify-content-center mb-2"
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "#FFF3E0",
                color: "#E65100",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
              </svg>
            </div>
            <h4 className="fw-bold" style={{ color: "#1C2D24" }}>
              Change Your Password
            </h4>
            <p className="text-muted small">
              You are signing in with a temporary password and must set a new one before continuing.
            </p>
          </div>

          {/* General Error Banner */}
          {generalError && (
            <div
              className="alert alert-danger py-2 px-3 small mb-3"
              style={{ backgroundColor: "#FDEDED", borderColor: "#FFCDD2", color: "#D32F2F" }}
              role="alert"
            >
              {generalError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Current Password */}
            <div className="mb-3 text-start">
              <label htmlFor="current-password" className="form-label small fw-semibold" style={{ color: "#1C2D24" }}>
                Current (temporary) Password <span style={{ color: "#D32F2F" }}>*</span>
              </label>
              <input
                id="current-password"
                type="password"
                className="form-control"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isSubmitting}
                style={{ borderColor: "#DDE5E0", borderRadius: "6px" }}
              />
            </div>

            {/* New Password */}
            <div className="mb-3 text-start">
              <label htmlFor="new-password" className="form-label small fw-semibold" style={{ color: "#1C2D24" }}>
                New Password <span style={{ color: "#D32F2F" }}>*</span>
              </label>
              <input
                id="new-password"
                type="password"
                className="form-control"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isSubmitting}
                style={{ borderColor: "#DDE5E0", borderRadius: "6px" }}
              />
            </div>

            {/* Confirm New Password */}
            <div className="mb-3 text-start">
              <label htmlFor="confirm-password" className="form-label small fw-semibold" style={{ color: "#1C2D24" }}>
                Confirm New Password <span style={{ color: "#D32F2F" }}>*</span>
              </label>
              <input
                id="confirm-password"
                type="password"
                className="form-control"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting}
                style={{ borderColor: "#DDE5E0", borderRadius: "6px" }}
              />
            </div>

            {/* Password Policy Live Checklist */}
            <div
              className="p-3 mb-4 rounded text-start"
              style={{ backgroundColor: "#F1F5F3", border: "1px solid #DDE5E0" }}
            >
              <p className="small fw-semibold mb-2" style={{ color: "#1C2D24" }}>
                Password must:
              </p>
              <ul className="list-unstyled mb-0 small" style={{ fontSize: "12px" }}>
                <li className="d-flex align-items-center mb-1" style={{ color: hasMinLength ? "#2E7D32" : "#555" }}>
                  <span className="me-2">{hasMinLength ? "✔" : "○"}</span> Be at least 8 characters
                </li>
                <li className="d-flex align-items-center mb-1" style={{ color: hasUppercase ? "#2E7D32" : "#555" }}>
                  <span className="me-2">{hasUppercase ? "✔" : "○"}</span> Include uppercase letter (A-Z)
                </li>
                <li className="d-flex align-items-center mb-1" style={{ color: hasLowercase ? "#2E7D32" : "#555" }}>
                  <span className="me-2">{hasLowercase ? "✔" : "○"}</span> Include lowercase letter (a-z)
                </li>
                <li className="d-flex align-items-center mb-1" style={{ color: hasNumber ? "#2E7D32" : "#555" }}>
                  <span className="me-2">{hasNumber ? "✔" : "○"}</span> Include a number (0-9)
                </li>
                <li className="d-flex align-items-center" style={{ color: hasSpecial ? "#2E7D32" : "#555" }}>
                  <span className="me-2">{hasSpecial ? "✔" : "○"}</span> Include a special character (!@#$%^&*...)
                </li>
              </ul>
            </div>

            {/* Submit & Cancel */}
            <button
              type="submit"
              className="btn w-100 py-2 fw-semibold text-white mb-2 d-flex align-items-center justify-content-center"
              style={{
                backgroundColor: "#006B3C",
                borderColor: "#006B3C",
                borderRadius: "6px",
                minHeight: "44px",
              }}
              disabled={isSubmitting || !isPolicySatisfied || !isMatch}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Saving...
                </>
              ) : (
                "Update Password & Continue"
              )}
            </button>

            <button
              type="button"
              className="btn btn-link w-100 text-muted small"
              onClick={logout}
              disabled={isSubmitting}
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
