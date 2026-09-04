import React from "react";
import { useRequester } from "../context/RequesterContext";

interface HeaderProps {
  activeTab: "my-tickets" | "create-ticket" | "system-check";
  onTabChange: (tab: "my-tickets" | "create-ticket" | "system-check") => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  const { currentRequester, openSelector } = useRequester();

  return (
    <header className="zg-header py-2 px-3 mb-4">
      <div className="container-fluid d-flex flex-wrap align-items-center justify-content-between">
        {/* Left: Brand and Navigation */}
        <div className="d-flex align-items-center">
          <div
            className="d-flex align-items-center me-4 cursor-pointer"
            style={{ cursor: "pointer" }}
            onClick={() => onTabChange("my-tickets")}
          >
            <span className="fs-4 fw-bold text-white me-2">TokTickIT</span>
            <span className="badge bg-white text-success fw-normal d-none d-sm-inline-block">
              IT Desk
            </span>
          </div>

          <nav className="nav nav-pills">
            <button
              type="button"
              className={`nav-link ${activeTab === "my-tickets" ? "active" : ""}`}
              onClick={() => onTabChange("my-tickets")}
            >
              My Tickets
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === "create-ticket" ? "active" : ""}`}
              onClick={() => onTabChange("create-ticket")}
            >
              Create Ticket
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === "system-check" ? "active" : ""}`}
              onClick={() => onTabChange("system-check")}
            >
              System Status
            </button>
          </nav>
        </div>

        {/* Right: Development Requester Context Badge */}
        <div className="d-flex align-items-center mt-2 mt-md-0">
          {currentRequester ? (
            <div className="d-flex align-items-center bg-white text-dark py-1 px-3 rounded-pill shadow-sm">
              <div className="me-2 text-end">
                <div className="fw-semibold text-truncate" style={{ maxWidth: 180, fontSize: "0.85rem" }}>
                  {currentRequester.name}
                </div>
                <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                  {currentRequester.department}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary py-0 px-2 ms-2"
                style={{ fontSize: "0.75rem" }}
                onClick={openSelector}
                title="Switch Development Requester"
              >
                Change
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-light fw-semibold text-success shadow-sm"
              onClick={openSelector}
            >
              Select Requester
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
