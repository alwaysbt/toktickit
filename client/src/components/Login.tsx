import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import * as api from "../api";
import type { Category } from "../types";

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Field validation errors
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");

  // System Status Check (Lab 1 smoke check support)
  const [systemState, setSystemState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [categories, setCategories] = useState<Category[]>([]);
  const [systemError, setSystemError] = useState("");

  const handleCheckSystem = async () => {
    setSystemState("loading");
    setSystemError("");
    try {
      const res = await api.checkSystem();
      setCategories(res.categories);
      setSystemState("success");
    } catch (err) {
      setSystemState("error");
      setSystemError(err instanceof Error ? err.message : "Unable to connect to TokTickIT API");
    }
  };

  const validate = () => {
    let isValid = true;
    setEmailError("");
    setPasswordError("");
    setGeneralError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Email address is required");
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address");
      isValid = false;
    }

    if (!password) {
      setPasswordError("Password is required");
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    setGeneralError("");

    try {
      await login(email.trim(), password);
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : "";
      const msg =
        rawMsg.toLowerCase().includes("invalid email") ||
        rawMsg.toLowerCase().includes("invalid password") ||
        !rawMsg
          ? "Invalid email or password. Please try again."
          : rawMsg;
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
        style={{ width: "100%", maxWidth: "440px", borderRadius: "8px" }}
      >
        <div className="card-body p-4 p-sm-5">
          {/* Brand Header */}
          <div className="text-center mb-4">
            <div
              className="d-inline-flex align-items-center justify-content-center mb-2"
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "#EAF6EF",
                color: "#006B3C",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z" />
              </svg>
            </div>
            <h3 className="fw-bold" style={{ color: "#006B3C", margin: 0 }}>
              TokTickIT
            </h3>
            <p className="text-muted small mt-1">Sign in to your account</p>
          </div>

          {/* General Safe Error Feedback */}
          {generalError && (
            <div
              className="alert alert-danger py-2 px-3 small mb-3 d-flex align-items-center"
              style={{ backgroundColor: "#FDEDED", borderColor: "#FFCDD2", color: "#D32F2F" }}
              role="alert"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="me-2 flex-shrink-0">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              <span>{generalError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div className="mb-3 text-start">
              <label htmlFor="login-email" className="form-label small fw-semibold" style={{ color: "#1C2D24" }}>
                Email Address <span style={{ color: "#D32F2F" }}>*</span>
              </label>
              <input
                id="login-email"
                type="email"
                className={`form-control ${emailError ? "is-invalid" : ""}`}
                placeholder="user@toktickit.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                disabled={isSubmitting}
                style={{ borderColor: emailError ? "#D32F2F" : "#DDE5E0", borderRadius: "6px" }}
              />
              {emailError && (
                <div className="text-danger small mt-1" style={{ fontSize: "12px", color: "#D32F2F" }}>
                  {emailError}
                </div>
              )}
            </div>

            {/* Password Field */}
            <div className="mb-4 text-start">
              <label htmlFor="login-password" className="form-label small fw-semibold" style={{ color: "#1C2D24" }}>
                Password <span style={{ color: "#D32F2F" }}>*</span>
              </label>
              <div className="input-group">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className={`form-control ${passwordError ? "is-invalid" : ""}`}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError("");
                  }}
                  disabled={isSubmitting}
                  style={{ borderColor: passwordError ? "#D32F2F" : "#DDE5E0", borderRadius: "6px 0 0 6px" }}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ borderColor: "#DDE5E0", borderRadius: "0 6px 6px 0" }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {passwordError && (
                <div className="text-danger small mt-1" style={{ fontSize: "12px", color: "#D32F2F" }}>
                  {passwordError}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn w-100 py-2 fw-semibold text-white d-flex align-items-center justify-content-center"
              style={{
                backgroundColor: "#006B3C",
                borderColor: "#006B3C",
                borderRadius: "6px",
                minHeight: "44px",
              }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* System Status Check for Service Availability (Lab 1 compatibility) */}
          <div className="mt-4 pt-3 border-top text-center">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted small">Service Status</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={handleCheckSystem}
                disabled={systemState === "loading"}
              >
                {systemState === "loading" ? "loading..." : "Check System"}
              </button>
            </div>

            {systemState === "success" && (
              <div className="alert alert-success py-2 px-3 mb-0 small text-start">
                <strong>System Status: Online</strong>
                <div className="mt-1 d-flex flex-wrap gap-1">
                  {categories.map((c) => (
                    <span key={c.id} className="badge bg-light text-success border">
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {systemState === "error" && (
              <div className="alert alert-danger py-2 px-3 mb-0 small text-start">
                <strong>System Status: Offline</strong>
                <div>{systemError}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
