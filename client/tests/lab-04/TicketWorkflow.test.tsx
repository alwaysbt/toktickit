import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffTicketDetail } from "../../src/components/StaffTicketDetail";
import * as api from "../../src/api";
import type { Ticket, StaffUser } from "../../src/types";

// Mock AuthContext
let mockUserRole: "IT_STAFF" | "ADMINISTRATOR" = "IT_STAFF";

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 2,
      email: "michael.brown@toktickit.com",
      fullName: "Michael Brown",
      role: mockUserRole,
      mustChangePassword: false,
    },
    token: "fake-staff-token",
  }),
}));

vi.mock("../../src/api", async () => {
  const actual = await vi.importActual<typeof import("../../src/api")>("../../src/api");
  return {
    ...actual,
    fetchStaffTicketDetail: vi.fn(),
    fetchStaffUsers: vi.fn(),
    updateTicketStatus: vi.fn(),
    fetchActionsTaken: vi.fn(),
  };
});

const baseMockTicket: Ticket = {
  id: 201,
  ticketNumber: "TKT-2026-000201",
  requesterId: 1,
  categoryId: 2,
  relatedSystemId: 6,
  summary: "VPN Client authentication loop",
  description: "Unable to complete 2FA challenge when connecting to KMUTT-VPN.",
  requestedPriority: "HIGH",
  itPriority: "HIGH",
  currentStatus: "Open",
  requesterResolved: false,
  category: { id: 2, name: "Network" },
  relatedSystem: { id: 6, name: "VPN", isActive: true },
  requester: {
    id: 1,
    fullName: "Jennifer Anderson",
    email: "jennifer.anderson@toktickit.com",
    department: "Finance",
  },
  ownerId: 2,
  owner: {
    id: 2,
    fullName: "Michael Brown",
    email: "michael.brown@toktickit.com",
  },
  attachments: [],
  publicComments: [],
  internalNotes: [],
  actionsTaken: [],
  createdAt: "2026-10-30T08:00:00.000Z",
  updatedAt: "2026-10-30T08:30:00.000Z",
};

const mockStaffList: StaffUser[] = [
  { id: 2, fullName: "Michael Brown", email: "michael.brown@toktickit.com", role: "IT_STAFF" },
  { id: 3, fullName: "David Lee", email: "david.lee@toktickit.com", role: "IT_STAFF" },
];

describe("Lab 4 Ticket Workflow & Concurrency Component Tests (UI-04, UI-05 / AC-05 to AC-08)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserRole = "IT_STAFF";
    vi.mocked(api.fetchStaffTicketDetail).mockResolvedValue(baseMockTicket);
    vi.mocked(api.fetchStaffUsers).mockResolvedValue(mockStaffList);
    vi.mocked(api.fetchActionsTaken).mockResolvedValue([]);
  });

  // UI-04 / AC-05: Dropdown displays only valid permitted transitions from current status
  it("UI-04 / AC-05: renders only permitted next transitions in Current Status dropdown for Open ticket", async () => {
    render(<StaffTicketDetail ticketId={201} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "TKT-2026-000201" })).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText(/Current Status/i) as HTMLSelectElement;
    expect(statusSelect).toBeInTheDocument();

    // From "Open", permitted next states are: In Progress, Waiting for Requester, Resolved, Cancelled
    const options = Array.from(statusSelect.options).map((opt) => opt.text.trim());
    expect(options).toContain("Open (Current)");
    expect(options).toContain("→ In Progress");
    expect(options).toContain("→ Waiting for Requester");
    expect(options).toContain("→ Resolved");
    expect(options).toContain("→ Cancelled");

    // Invalid jumps like "New" or "Closed" or "Reopened" should NOT be present
    expect(options).not.toContain("→ New");
    expect(options).not.toContain("→ Closed");
    expect(options).not.toContain("→ Reopened");
  });

  // Reopen restriction: Closed ticket cannot be reopened by IT Staff
  it("renders no transition options for Closed ticket when user is IT Staff", async () => {
    const closedTicket = { ...baseMockTicket, currentStatus: "Closed" };
    vi.mocked(api.fetchStaffTicketDetail).mockResolvedValueOnce(closedTicket);

    render(<StaffTicketDetail ticketId={201} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "TKT-2026-000201" })).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText(/Current Status/i) as HTMLSelectElement;
    expect(statusSelect.disabled).toBe(true);
    expect(screen.getByText(/Terminal status reached/i)).toBeInTheDocument();
  });

  // Reopen permission: Closed ticket CAN be reopened when user is Administrator (BR-07)
  it("renders Reopened option for Closed ticket when user is Administrator (BR-07)", async () => {
    mockUserRole = "ADMINISTRATOR";
    const closedTicket = { ...baseMockTicket, currentStatus: "Closed" };
    vi.mocked(api.fetchStaffTicketDetail).mockResolvedValueOnce(closedTicket);

    render(<StaffTicketDetail ticketId={201} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "TKT-2026-000201" })).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText(/Current Status/i) as HTMLSelectElement;
    expect(statusSelect.disabled).toBe(false);
    const options = Array.from(statusSelect.options).map((opt) => opt.text.trim());
    expect(options).toContain("→ Reopened");
  });

  // Resolution Gate Advisory Banner rendering
  it("renders requester advisory banner when ticket has requesterResolved = true", async () => {
    const advisoryTicket = { ...baseMockTicket, requesterResolved: true, currentStatus: "In Progress" };
    vi.mocked(api.fetchStaffTicketDetail).mockResolvedValueOnce(advisoryTicket);

    render(<StaffTicketDetail ticketId={201} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId("advisory-resolution-banner")).toBeInTheDocument();
      expect(screen.getByText(/Requester indicated this issue appears resolved/i)).toBeInTheDocument();
    });
  });

  // UI-05 / AC-08: Stale update triggers 409 Conflict dialog with Reload action
  it("UI-05 / AC-08: displays non-dismissible conflict modal and reloads ticket on collision", async () => {
    const user = userEvent.setup();

    // Mock API updateTicketStatus throwing a 409 conflict
    const conflictErr = new Error("This ticket has been modified by another user.") as Error & {
      isConflict: boolean;
      status: number;
    };
    conflictErr.isConflict = true;
    conflictErr.status = 409;
    vi.mocked(api.updateTicketStatus).mockRejectedValueOnce(conflictErr);

    render(<StaffTicketDetail ticketId={201} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "TKT-2026-000201" })).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText(/Current Status/i);
    await user.selectOptions(statusSelect, "In Progress");

    // Conflict modal should be triggered
    await waitFor(() => {
      expect(screen.getByTestId("conflict-modal")).toBeInTheDocument();
      expect(screen.getByText(/Ticket Updated by Another User/i)).toBeInTheDocument();
      expect(screen.getByTestId("reload-ticket-button")).toBeInTheDocument();
    });

    // Fresh ticket on reload
    const reloadedTicket = {
      ...baseMockTicket,
      currentStatus: "In Progress",
      updatedAt: "2026-10-30T09:00:00.000Z",
    };
    vi.mocked(api.fetchStaffTicketDetail).mockResolvedValueOnce(reloadedTicket);

    // Click Reload Ticket
    await user.click(screen.getByTestId("reload-ticket-button"));

    await waitFor(() => {
      expect(screen.queryByTestId("conflict-modal")).not.toBeInTheDocument();
      expect(api.fetchStaffTicketDetail).toHaveBeenCalledTimes(2);
    });
  });
});
