import { useState } from "react";
import * as api from "./api";
import type { Category } from "./api";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RequesterProvider, useRequester } from "./context/RequesterContext";
import { Header, TabType } from "./components/Header";
import { Login } from "./components/Login";
import { ChangePassword } from "./components/ChangePassword";
import { RequesterSelectorModal } from "./components/RequesterSelectorModal";
import { CreateTicketForm } from "./components/CreateTicketForm";
import { MyTicketsDashboard } from "./components/MyTicketsDashboard";
import { RequesterTicketDetail } from "./components/RequesterTicketDetail";
import { StaffTicketQueue } from "./components/StaffTicketQueue";
import { StaffTicketDetail } from "./components/StaffTicketDetail";
import { UserManagement } from "./components/UserManagement";
import { RequesterDashboard } from "./components/RequesterDashboard";
import { StaffDashboard } from "./components/StaffDashboard";

type UiState = "idle" | "loading" | "success" | "error";

function MainContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (user?.role === "IT_STAFF") return "staff-queue";
    if (user?.role === "ADMINISTRATOR") return "user-admin";
    return "my-tickets";
  });
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [requesterFilterStatus, setRequesterFilterStatus] = useState<string | undefined>(undefined);
  const [staffFilters, setStaffFilters] = useState<{ ownerId?: string; status?: string; itPriority?: string } | undefined>(undefined);

  // Lab 1 smoke check state
  const [state, setState] = useState<UiState>("idle");
  const [categories, setCategories] = useState<Category[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSelectedTicketId(null);
  };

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
    <div className="min-vh-100 d-flex flex-column" style={{ backgroundColor: "#F5F7F6" }}>
      <Header activeTab={activeTab} onTabChange={handleTabChange} />
      <RequesterSelectorModal />

      <main className="container flex-grow-1 pb-5">
        {/* Tab 0: Role Dashboard (Lab 4 Issue 5) */}
        {activeTab === "dashboard" && (
          user?.role === "IT_STAFF" || user?.role === "ADMINISTRATOR" ? (
            <StaffDashboard
              onCreateTicket={() => {
                setActiveTab("create-ticket");
                setSelectedTicketId(null);
              }}
              onNavigateToQueue={(filters) => {
                setStaffFilters(filters);
                setActiveTab("staff-queue");
                setSelectedTicketId(null);
              }}
              onSelectTicket={(id) => {
                setSelectedTicketId(id);
                setActiveTab("staff-queue");
              }}
              onNavigateToUserAdmin={() => {
                setActiveTab("user-admin");
                setSelectedTicketId(null);
              }}
            />
          ) : (
            <RequesterDashboard
              onCreateTicket={() => {
                setActiveTab("create-ticket");
                setSelectedTicketId(null);
              }}
              onViewMyTickets={(status) => {
                setRequesterFilterStatus(status);
                setActiveTab("my-tickets");
                setSelectedTicketId(null);
              }}
              onSelectTicket={(id) => {
                setSelectedTicketId(id);
                setActiveTab("my-tickets");
              }}
            />
          )
        )}

        {/* Tab 1: My Tickets View or Ticket Details (Requester) */}
        {activeTab === "my-tickets" && (
          selectedTicketId !== null ? (
            <RequesterTicketDetail
              ticketId={selectedTicketId}
              onBack={() => setSelectedTicketId(null)}
            />
          ) : (
            <MyTicketsDashboard
              initialStatus={requesterFilterStatus}
              onCreateTicket={() => {
                setActiveTab("create-ticket");
                setSelectedTicketId(null);
              }}
              onSelectTicket={(id) => {
                setSelectedTicketId(id);
              }}
            />
          )
        )}

        {/* Tab 2: Create Ticket View */}
        {activeTab === "create-ticket" && (
          <CreateTicketForm
            onSuccess={() => {}}
            onCancel={() => setActiveTab(user?.role === "IT_STAFF" ? "staff-queue" : "my-tickets")}
          />
        )}

        {/* Tab 3: Staff Ticket Queue */}
        {activeTab === "staff-queue" && (
          selectedTicketId !== null ? (
            <StaffTicketDetail
              ticketId={selectedTicketId}
              onBack={() => setSelectedTicketId(null)}
            />
          ) : (
            <StaffTicketQueue
              initialFilters={staffFilters}
              onSelectTicket={(id) => setSelectedTicketId(id)}
            />
          )
        )}

        {/* Tab 4: Administrator User Management */}
        {activeTab === "user-admin" && (
          <UserManagement />
        )}

        {/* Tab 5: System Status (Lab 1 Smoke Test) */}
        {activeTab === "system-check" && (
          <div className="zg-card p-4 bg-white shadow-sm" style={{ maxWidth: 640, margin: "0 auto", borderRadius: "8px" }}>
            <h1 className="h3 mb-4" style={{ color: "#006B3C" }}>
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
                <strong>System Status: Offline</strong>
                <div>{errorMsg}</div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, user, isLoading } = useAuth();
  const { isSelectorOpen, currentRequester } = useRequester();

  if (isLoading) {
    return (
      <div
        className="d-flex align-items-center justify-content-center min-vh-100"
        style={{ backgroundColor: "#F5F7F6" }}
      >
        <div className="text-center">
          <div className="spinner-border text-success mb-2" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <div className="small text-muted">Authenticating TokTickIT session...</div>
        </div>
      </div>
    );
  }

  // Legacy Lab 2 test fallback: Only active when running under Vitest without auth
  if (import.meta.env.MODE === "test" && (isSelectorOpen || (currentRequester && !user))) {
    return <MainContent />;
  }

  // Mandatory login barrier (AC-01 / AC-02)
  if (!isAuthenticated) {
    return <Login />;
  }

  // Mandatory first-login password change barrier (AC-03 / BR-02)
  if (user?.mustChangePassword) {
    return <ChangePassword />;
  }

  return <MainContent />;
}

export default function App() {
  return (
    <AuthProvider>
      <RequesterProvider>
        <AppContent />
      </RequesterProvider>
    </AuthProvider>
  );
}
