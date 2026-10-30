import React from "react";
import { useAuth } from "../context/AuthContext";
import { useRequester } from "../context/RequesterContext";

export type TabType = "dashboard" | "my-tickets" | "create-ticket" | "staff-queue" | "user-admin" | "system-check";

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  let user: any = null;
  let logout: any = () => {};

  try {
    const auth = useAuth();
    user = auth.user;
    logout = auth.logout;
  } catch {
    // Graceful fallback when rendered in isolated tests without AuthProvider
  }

  let currentRequester: any = null;
  let openSelector: any = () => {};
  try {
    const reqCtx = useRequester();
    currentRequester = reqCtx.currentRequester;
    openSelector = reqCtx.openSelector;
  } catch {
    // Graceful fallback
  }

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case "ADMINISTRATOR":
        return <span className="badge bg-danger text-white ms-2">Admin</span>;
      case "IT_STAFF":
        return <span className="badge bg-warning text-dark ms-2">IT Staff</span>;
      case "REQUESTER":
      default:
        return <span className="badge bg-success text-white ms-2">Requester</span>;
    }
  };

  const displayName = user?.fullName || currentRequester?.name;
  const displayDept = currentRequester?.department || "";

  return (
    <header className="zg-header py-2 px-3 mb-4" style={{ backgroundColor: "#006B3C" }}>
      <div className="container-fluid d-flex flex-wrap align-items-center justify-content-between">
        {/* Left: Brand and Navigation */}
        <div className="d-flex align-items-center">
          <div
            className="d-flex align-items-center me-4 cursor-pointer"
            style={{ cursor: "pointer" }}
            onClick={() => onTabChange("dashboard")}
          >
            <span className="fs-4 fw-bold text-white me-2">TokTickIT</span>
            <span className="badge bg-white text-success fw-normal d-none d-sm-inline-block">
              IT Desk
            </span>
          </div>

          <nav className="nav nav-pills">
            {/* Requester Tabs */}
            {(!user || user.role === "REQUESTER") && (
              <>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "dashboard" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("dashboard")}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "my-tickets" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("my-tickets")}
                >
                  My Tickets
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "create-ticket" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("create-ticket")}
                >
                  Create Ticket
                </button>
              </>
            )}

            {/* IT Staff Tabs */}
            {user?.role === "IT_STAFF" && (
              <>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "dashboard" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("dashboard")}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "staff-queue" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("staff-queue")}
                >
                  Ticket Queue
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "create-ticket" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("create-ticket")}
                >
                  Create Ticket
                </button>
              </>
            )}

            {/* Administrator Tabs */}
            {user?.role === "ADMINISTRATOR" && (
              <>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "dashboard" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("dashboard")}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "staff-queue" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("staff-queue")}
                >
                  Ticket Queue
                </button>
                <button
                  type="button"
                  className={`nav-link text-white ${activeTab === "user-admin" ? "active bg-success" : ""}`}
                  onClick={() => onTabChange("user-admin")}
                >
                  User Management
                </button>
              </>
            )}

            <button
              type="button"
              className={`nav-link text-white ${activeTab === "system-check" ? "active bg-success" : ""}`}
              onClick={() => onTabChange("system-check")}
            >
              System Status
            </button>
          </nav>
        </div>

        {/* Right: Authenticated User Profile / Requester Display */}
        <div className="d-flex align-items-center mt-2 mt-md-0">
          {displayName && (
            <div className="d-flex align-items-center bg-white text-dark py-1 px-3 rounded-pill shadow-sm">
              <div className="me-2 text-end">
                <div className="fw-semibold text-truncate d-inline-block" style={{ maxWidth: 180, fontSize: "0.85rem" }}>
                  {displayName}
                </div>
                {displayDept && (
                  <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                    {displayDept}
                  </div>
                )}
              </div>
              {user ? (
                <>
                  {getRoleBadge(user.role)}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger py-0 px-2 ms-2"
                    style={{ fontSize: "0.75rem" }}
                    onClick={logout}
                    title="Sign out of TokTickIT"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary py-0 px-2 ms-2"
                  style={{ fontSize: "0.75rem" }}
                  onClick={openSelector}
                  title="Switch Development Requester"
                >
                  Change
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
