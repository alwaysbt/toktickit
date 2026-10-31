import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RequesterDashboard } from "../../src/components/RequesterDashboard";
import * as api from "../../src/api";
import type { RequesterDashboardData } from "../../src/types";

// Mock AuthContext
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "sarah.johnson@toktickit.com",
      fullName: "Sarah Johnson",
      role: "REQUESTER",
      mustChangePassword: false,
    },
    token: "fake-requester-token",
  }),
}));

vi.mock("../../src/api", async () => {
  const actual = await vi.importActual<typeof import("../../src/api")>("../../src/api");
  return {
    ...actual,
    fetchRequesterDashboard: vi.fn(),
  };
});

const mockRequesterData: RequesterDashboardData = {
  metrics: {
    openTickets: 3,
    inProgress: 2,
    waitingForRequester: 1,
    recentlyResolved: 4,
    closed: 8,
  },
  recentTickets: [
    {
      id: 101,
      ticketNumber: "TKT-2026-000101",
      summary: "Laptop battery drains quickly in library",
      currentStatus: "In Progress",
      requestedPriority: "MEDIUM",
      updatedAt: "2026-10-30T10:00:00.000Z",
    },
    {
      id: 102,
      ticketNumber: "TKT-2026-000102",
      summary: "VPN Certificate expired on mobile client",
      currentStatus: "Waiting for Requester",
      requestedPriority: "HIGH",
      updatedAt: "2026-10-30T09:30:00.000Z",
    },
  ],
};

describe("Lab 4 Requester Dashboard Component Tests (UI-07, UI-08 / AC-09, AC-11)", () => {
  const onCreateTicketMock = vi.fn();
  const onViewMyTicketsMock = vi.fn();
  const onSelectTicketMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.fetchRequesterDashboard).mockResolvedValue(mockRequesterData);
  });

  it("UI-07 / AC-09: renders welcome header, 5 metric cards, and recent tickets table", async () => {
    render(
      <RequesterDashboard
        onCreateTicket={onCreateTicketMock}
        onViewMyTickets={onViewMyTicketsMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    // Welcome greeting
    await waitFor(() => {
      expect(screen.getByText(/Welcome, Sarah Johnson!/i)).toBeInTheDocument();
    });

    // Metric cards
    expect(screen.getByTestId("metric-open-tickets")).toHaveTextContent("3");
    expect(screen.getByTestId("metric-in-progress")).toHaveTextContent("2");
    expect(screen.getByTestId("metric-waiting")).toHaveTextContent("1");
    expect(screen.getByTestId("metric-resolved")).toHaveTextContent("4");
    expect(screen.getByTestId("metric-closed")).toHaveTextContent("8");

    // Recent Tickets rows
    expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("TKT-2026-000102").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Laptop battery drains quickly/i).length).toBeGreaterThanOrEqual(1);
  });

  it("UI-08 / AC-11: triggers drill-down navigation when clicking metric cards", async () => {
    const user = userEvent.setup();
    render(
      <RequesterDashboard
        onCreateTicket={onCreateTicketMock}
        onViewMyTickets={onViewMyTicketsMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("metric-open-tickets")).toBeInTheDocument();
    });

    // Click My Open Tickets
    await user.click(screen.getByTestId("metric-open-tickets"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith("open");

    // Click In Progress
    await user.click(screen.getByTestId("metric-in-progress"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith("In Progress");

    // Click Waiting
    await user.click(screen.getByTestId("metric-waiting"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith("Waiting for Requester");

    // Click Recently Resolved
    await user.click(screen.getByTestId("metric-resolved"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith("Resolved");

    // Click Closed
    await user.click(screen.getByTestId("metric-closed"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith("Closed");
  });

  it("handles quick actions and ticket row selection", async () => {
    const user = userEvent.setup();
    render(
      <RequesterDashboard
        onCreateTicket={onCreateTicketMock}
        onViewMyTickets={onViewMyTicketsMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-create-ticket-button")).toBeInTheDocument();
    });

    // Click Create Ticket button
    await user.click(screen.getByTestId("dashboard-create-ticket-button"));
    expect(onCreateTicketMock).toHaveBeenCalledTimes(1);

    // Click View All button
    await user.click(screen.getByTestId("dashboard-view-all-button"));
    expect(onViewMyTicketsMock).toHaveBeenCalledWith();

    // Click Recent ticket row
    const row = screen.getByTestId("recent-ticket-row-101");
    await user.click(row);
    expect(onSelectTicketMock).toHaveBeenCalledWith(101);
  });

  it("renders empty state when requester has no recent tickets", async () => {
    vi.mocked(api.fetchRequesterDashboard).mockResolvedValueOnce({
      metrics: { openTickets: 0, inProgress: 0, waitingForRequester: 0, recentlyResolved: 0, closed: 0 },
      recentTickets: [],
    });

    render(
      <RequesterDashboard
        onCreateTicket={onCreateTicketMock}
        onViewMyTickets={onViewMyTicketsMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("empty-recent-tickets")).toBeInTheDocument();
      expect(screen.getByText("No recent tickets logged.")).toBeInTheDocument();
    });
  });
});
