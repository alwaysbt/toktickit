import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffDashboard } from "../../src/components/StaffDashboard";
import * as api from "../../src/api";
import type { StaffDashboardData } from "../../src/types";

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
    fetchStaffDashboard: vi.fn(),
  };
});

const mockStaffData: StaffDashboardData = {
  metrics: {
    unassigned: 6,
    myAssigned: 5,
    byStatus: {
      New: 4,
      Open: 7,
      InProgress: 5,
      WaitingForRequester: 3,
      Resolved: 8,
    },
    byPriority: {
      CRITICAL: 2,
      HIGH: 6,
      MEDIUM: 12,
      LOW: 4,
    },
  },
  recentTickets: [
    {
      id: 201,
      ticketNumber: "TKT-2026-000201",
      summary: "Core Switch 10G link down in building 4",
      currentStatus: "Open",
      itPriority: "CRITICAL",
      owner: null,
      updatedAt: "2026-10-30T10:00:00.000Z",
    },
    {
      id: 202,
      ticketNumber: "TKT-2026-000202",
      summary: "Faculty grading portal database timeout",
      currentStatus: "In Progress",
      itPriority: "HIGH",
      owner: { id: 2, fullName: "Michael Brown" },
      updatedAt: "2026-10-30T09:45:00.000Z",
    },
  ],
};

const mockAdminData: StaffDashboardData = {
  ...mockStaffData,
  adminMetrics: {
    totalUsers: 14,
    activeStaff: 4,
    activeRequesters: 8,
  },
};

describe("Lab 4 Staff & Admin Dashboard Component Tests (UI-06, UI-08 / AC-10, AC-11)", () => {
  const onCreateTicketMock = vi.fn();
  const onNavigateToQueueMock = vi.fn();
  const onSelectTicketMock = vi.fn();
  const onNavigateToUserAdminMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUserRole = "IT_STAFF";
    vi.mocked(api.fetchStaffDashboard).mockResolvedValue(mockStaffData);
  });

  it("UI-06 / AC-10: renders operational metric cards and recent queue activity table for IT Staff", async () => {
    render(
      <StaffDashboard
        onCreateTicket={onCreateTicketMock}
        onNavigateToQueue={onNavigateToQueueMock}
        onSelectTicket={onSelectTicketMock}
        onNavigateToUserAdmin={onNavigateToUserAdminMock}
      />
    );

    // Welcome Header
    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Michael Brown!/i)).toBeInTheDocument();
    });

    // Metric cards
    expect(screen.getByTestId("metric-unassigned")).toHaveTextContent("6");
    expect(screen.getByTestId("metric-my-assigned")).toHaveTextContent("5");
    expect(screen.getByTestId("metric-waiting-requester")).toHaveTextContent("3");
    expect(screen.getByTestId("metric-critical")).toHaveTextContent("2");

    // Queue activity rows
    expect(screen.getAllByText("TKT-2026-000201").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("TKT-2026-000202").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Core Switch 10G link down/i).length).toBeGreaterThanOrEqual(1);

    // IT Staff should NOT see the admin user metrics card
    expect(screen.queryByTestId("admin-user-metrics-card")).not.toBeInTheDocument();
  });

  it("UI-08 / AC-11: triggers queue drill-down filters when clicking metric cards", async () => {
    const user = userEvent.setup();
    render(
      <StaffDashboard
        onCreateTicket={onCreateTicketMock}
        onNavigateToQueue={onNavigateToQueueMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("metric-unassigned")).toBeInTheDocument();
    });

    // Click Unassigned
    await user.click(screen.getByTestId("metric-unassigned"));
    expect(onNavigateToQueueMock).toHaveBeenCalledWith({ ownerId: "unassigned" });

    // Click My Assigned
    await user.click(screen.getByTestId("metric-my-assigned"));
    expect(onNavigateToQueueMock).toHaveBeenCalledWith({ ownerId: "2" });

    // Click Waiting for Requester
    await user.click(screen.getByTestId("metric-waiting-requester"));
    expect(onNavigateToQueueMock).toHaveBeenCalledWith({ status: "Waiting for Requester" });

    // Click Critical Priority
    await user.click(screen.getByTestId("metric-critical"));
    expect(onNavigateToQueueMock).toHaveBeenCalledWith({ itPriority: "CRITICAL" });
  });

  it("renders Admin System User Overview and allows navigation to User Management when user is Admin", async () => {
    const user = userEvent.setup();
    mockUserRole = "ADMINISTRATOR";
    vi.mocked(api.fetchStaffDashboard).mockResolvedValue(mockAdminData);

    render(
      <StaffDashboard
        onCreateTicket={onCreateTicketMock}
        onNavigateToQueue={onNavigateToQueueMock}
        onSelectTicket={onSelectTicketMock}
        onNavigateToUserAdmin={onNavigateToUserAdminMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("admin-user-metrics-card")).toBeInTheDocument();
    });

    expect(screen.getByText("14")).toBeInTheDocument(); // totalUsers
    expect(screen.getByText("4")).toBeInTheDocument(); // activeStaff
    expect(screen.getByText("8")).toBeInTheDocument(); // activeRequesters

    const manageBtn = screen.getByRole("button", { name: /Manage →/i });
    await user.click(manageBtn);
    expect(onNavigateToUserAdminMock).toHaveBeenCalledTimes(1);
  });

  it("triggers quick actions and selecting a recent queue ticket", async () => {
    const user = userEvent.setup();
    render(
      <StaffDashboard
        onCreateTicket={onCreateTicketMock}
        onNavigateToQueue={onNavigateToQueueMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("staff-create-ticket-button")).toBeInTheDocument();
    });

    // Click Create Ticket
    await user.click(screen.getByTestId("staff-create-ticket-button"));
    expect(onCreateTicketMock).toHaveBeenCalledTimes(1);

    // Click View Queue
    await user.click(screen.getByTestId("staff-view-queue-button"));
    expect(onNavigateToQueueMock).toHaveBeenCalledWith();

    // Click row to select ticket
    const row = screen.getByTestId("recent-queue-row-201");
    await user.click(row);
    expect(onSelectTicketMock).toHaveBeenCalledWith(201);
  });

  it("renders empty state when recent queue is empty", async () => {
    vi.mocked(api.fetchStaffDashboard).mockResolvedValueOnce({
      ...mockStaffData,
      recentTickets: [],
    });

    render(
      <StaffDashboard
        onCreateTicket={onCreateTicketMock}
        onNavigateToQueue={onNavigateToQueueMock}
        onSelectTicket={onSelectTicketMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("empty-queue-activity")).toBeInTheDocument();
      expect(screen.getByText("No recent queue tickets.")).toBeInTheDocument();
    });
  });
});
