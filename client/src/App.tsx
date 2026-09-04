import { useState } from "react";
import * as api from "./api";
import type { Category } from "./api";
import { RequesterProvider, useRequester } from "./context/RequesterContext";
import { Header } from "./components/Header";
import { RequesterSelectorModal } from "./components/RequesterSelectorModal";

type UiState = "idle" | "loading" | "success" | "error";
type TabType = "my-tickets" | "create-ticket" | "system-check";

function MainContent() {
  const { currentRequester, openSelector } = useRequester();
  const [activeTab, setActiveTab] = useState<TabType>("my-tickets");

  // Lab 1 smoke check state
  const [state, setState] = useState<UiState>("idle");
  const [categories, setCategories] = useState<Category[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");

  async function handleCheck() {
    setState("loading");
    setErrorMsg("");
    try {
      const res = await api.checkSystem();
      setCategories(res.categories);
      setState("success");
    } catch (err: unknown) {
      setState("error");
      const message = err instanceof Error ? err.message : "Unable to connect to TokTickIT API";
      setErrorMsg(message);
    }
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <RequesterSelectorModal />

      <main className="container flex-grow-1 pb-5">
        {/* Tab 1: My Tickets View */}
        {activeTab === "my-tickets" && (
          <div>
            <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
              <div>
                <h1 className="h3 mb-1 text-dark fw-bold">My Tickets</h1>
                <p className="text-muted mb-0">View and track all of your support requests.</p>
              </div>
              <button
                type="button"
                className="btn btn-zg-primary shadow-sm"
                onClick={() => setActiveTab("create-ticket")}
              >
                + Create Ticket
              </button>
            </div>

            {currentRequester ? (
              <div className="zg-card p-4 text-center">
                <div className="py-4">
                  <div className="fs-1 mb-2">📋</div>
                  <h4 className="fw-semibold text-dark mb-1">
                    Welcome to TokTickIT Service Desk
                  </h4>
                  <p className="text-muted" style={{ maxWidth: 450, margin: "0 auto" }}>
                    Active Requester: <strong>{currentRequester.name}</strong> ({currentRequester.department}).
                    Tickets for this requester will appear here once ticket creation (Issue 3 & 4) is implemented.
                  </p>
                </div>
              </div>
            ) : (
              <div className="zg-card p-4 text-center">
                <p className="text-muted mb-3">No requester selected.</p>
                <button
                  type="button"
                  className="btn btn-zg-primary"
                  onClick={openSelector}
                >
                  Choose Requester
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Create Ticket View */}
        {activeTab === "create-ticket" && (
          <div style={{ maxWidth: 860, margin: "0 auto" }}>
            <div className="mb-4">
              <h1 className="h3 mb-1 text-dark fw-bold">Create IT Support Ticket</h1>
              <p className="text-muted mb-0">Describe your technical issue or service request.</p>
            </div>
            <div className="zg-card p-4 text-center">
              <div className="py-4">
                <div className="fs-1 mb-2">🎫</div>
                <h5 className="fw-semibold text-dark">Ticket Submission Form</h5>
                <p className="text-muted" style={{ maxWidth: 480, margin: "0 auto" }}>
                  The 2-column Zen Green ticket creation form with file attachments will be activated in Issue 3.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: System Status (Lab 1 Smoke Test) */}
        {activeTab === "system-check" && (
          <div className="zg-card p-4" style={{ maxWidth: 640, margin: "0 auto" }}>
            <h1 className="h3 mb-4">
              TokTickIT <span className="text-secondary fw-normal">IT Service Desk</span>
            </h1>

            <button
              className="btn btn-success mb-3"
              onClick={handleCheck}
              disabled={state === "loading"}
            >
              {state === "loading" ? "loading..." : "Check System"}
            </button>

            {state === "success" && (
              <div className="mt-3">
                <p className="mb-3">System Status: Online</p>
                <p className="fw-semibold mb-2">Supported Request Categories:</p>
                <div className="table-responsive">
                  <table className="table table-bordered table-striped align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th scope="col" style={{ width: "60px" }} className="text-center">#</th>
                        <th scope="col">Category Name</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat, index) => (
                        <tr key={cat.id}>
                          <td className="text-center fw-bold">{index + 1}</td>
                          <td>{cat.name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {state === "error" && (
              <div className="mt-3">
                <p className="mb-1">System Status: Offline</p>
                <p className="text-muted">{errorMsg}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer System Checker section for Lab 1 backward-compatibility */}
        {activeTab !== "system-check" && (
          <div className="mt-5 pt-4 border-top">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <span className="text-muted small">Lab 1 Service Health Check</span>
              <button
                className="btn btn-sm btn-outline-success"
                onClick={handleCheck}
                disabled={state === "loading"}
              >
                {state === "loading" ? "loading..." : "Check System"}
              </button>
            </div>

            {state === "success" && (
              <div className="alert alert-success py-2 px-3 mb-0 small">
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

            {state === "error" && (
              <div className="alert alert-danger py-2 px-3 mb-0 small">
                <strong>System Status: Offline</strong> &mdash; {errorMsg}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <RequesterProvider>
      <MainContent />
    </RequesterProvider>
  );
}
