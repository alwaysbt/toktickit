import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffTicketDetail } from "../../src/components/StaffTicketDetail";
import * as api from "../../src/api";
import type { Ticket, StaffUser } from "../../src/types";

// Mock AuthContext
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 2,
      email: "michael.brown@toktickit.com",
      fullName: "Michael Brown",
      role: "IT_STAFF",
      mustChangePassword: false,
    },
    token: "fake-staff-token",
  }),
}));

const mockTicket: Ticket = {
  id: 101,
  ticketNumber: "TKT-2026-000101",
  requesterId: 1,
  categoryId: 2,
  relatedSystemId: 6,
  summary: "Laptop battery drains quickly in library",
  description: "Battery discharges completely within 30 minutes under normal load.",
  requestedPriority: "MEDIUM",
  itPriority: "HIGH",
  currentStatus: "Open",
  requesterResolved: false,
  category: { id: 2, name: "Hardware" },
  relatedSystem: { id: 6, name: "Corporate Laptop", isActive: true },
  requester: {
    id: 1,
    fullName: "Jennifer Anderson",
    email: "jennifer.anderson@toktickit.com",
    department: "Finance",
  },
  ownerId: null,
  owner: null,
  attachments: [
    {
      id: 1,
      ticketId: 101,
      originalName: "battery_report.pdf",
      mimeType: "application/pdf",
      sizeBytes: 102400,
      isRemoved: false,
      createdAt: "2026-09-19T06:30:00.000Z",
    },
  ],
  publicComments: [
    {
      id: 1,
      ticketId: 101,
      content: "Could you bring your laptop to the IT Desk?",
      createdAt: "2026-09-19T07:00:00.000Z",
      author: {
        id: 2,
        fullName: "Michael Brown",
        role: "IT_STAFF",
      },
    },
  ],
  internalNotes: [
    {
      id: 1,
      ticketId: 101,
      content: "OEM battery replacement part #BAT-994 ordered.",
      createdAt: "2026-09-19T07:15:00.000Z",
      author: {
        id: 2,
        fullName: "Michael Brown",
        role: "IT_STAFF",
      },
    },
  ],
  createdAt: "2026-09-19T06:30:00.000Z",
  updatedAt: "2026-09-19T07:15:00.000Z",
};

const mockStaffUsers: StaffUser[] = [
  {
    id: 2,
    fullName: "Michael Brown",
    email: "michael.brown@toktickit.com",
    role: "IT_STAFF",
  },
  {
    id: 5,
    fullName: "Sarah Johnson",
    email: "sarah.johnson@toktickit.com",
    role: "ADMINISTRATOR",
  },
];

describe("StaffTicketDetail Component Tests (UI-04 / AC-10, AC-11, AC-12)", () => {
  const onBackMock = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchStaffTicketDetail").mockResolvedValue({ ...mockTicket });
    vi.spyOn(api, "fetchStaffUsers").mockResolvedValue([...mockStaffUsers]);
  });

  it("renders ticket details, summary, description, and attachments", async () => {
    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Laptop battery drains quickly in library")).toBeInTheDocument();
      expect(screen.getByText("Jennifer Anderson")).toBeInTheDocument();
      expect(screen.getByText("battery_report.pdf")).toBeInTheDocument();
    });
  });

  it("allows IT staff to claim ticket ownership", async () => {
    const user = userEvent.setup();
    const updateOwnershipSpy = vi.spyOn(api, "updateTicketOwnership").mockResolvedValue({
      ...mockTicket,
      ownerId: 2,
      owner: { id: 2, fullName: "Michael Brown", email: "michael.brown@toktickit.com" },
    });

    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Claim Ticket/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Claim Ticket/i }));

    expect(updateOwnershipSpy).toHaveBeenCalledWith(101, { claim: true });
    await waitFor(() => {
      expect(screen.getByText("Ticket claimed successfully.")).toBeInTheDocument();
    });
  });

  it("allows updating IT priority independently of requested priority", async () => {
    const user = userEvent.setup();
    const updatePrioritySpy = vi.spyOn(api, "updateTicketPriority").mockResolvedValue({
      ...mockTicket,
      itPriority: "CRITICAL",
    });

    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/IT Priority/i)).toBeInTheDocument();
    });

    const prioritySelect = screen.getByLabelText(/IT Priority/i);
    await user.selectOptions(prioritySelect, "CRITICAL");

    expect(updatePrioritySpy).toHaveBeenCalledWith(101, "CRITICAL");
    await waitFor(() => {
      expect(screen.getByText("IT Priority updated successfully.")).toBeInTheDocument();
    });
  });

  it("enforces permitted status transitions and prompts confirmation for Resolved", async () => {
    const user = userEvent.setup();
    // Start with ticket in "In Progress"
    vi.spyOn(api, "fetchStaffTicketDetail").mockResolvedValue({
      ...mockTicket,
      currentStatus: "In Progress",
    });
    const updateStatusSpy = vi.spyOn(api, "updateTicketStatus").mockResolvedValue({
      ...mockTicket,
      currentStatus: "Resolved",
    });

    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Current Status/i)).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText(/Current Status/i);
    // Select Resolved from allowed transitions
    await user.selectOptions(statusSelect, "Resolved");

    // Expect confirmation modal to appear
    await waitFor(() => {
      expect(screen.getByText("Confirm Status Change")).toBeInTheDocument();
    });

    // Click confirm in modal
    const confirmBtn = screen.getByRole("button", { name: /Confirm Resolved/i });
    await user.click(confirmBtn);

    expect(updateStatusSpy).toHaveBeenCalledWith(101, "Resolved", expect.anything());
  });

  it("displays Requester Resolution banner when requesterResolved is true", async () => {
    vi.spyOn(api, "fetchStaffTicketDetail").mockResolvedValue({
      ...mockTicket,
      requesterResolved: true,
    });

    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(
        screen.getByText(/Requester indicated this issue appears resolved/i)
      ).toBeInTheDocument();
    });
  });

  it("allows switching between Public Comments and Internal Notes", async () => {
    const user = userEvent.setup();
    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    await waitFor(() => {
      expect(screen.getByText(/Could you bring your laptop to the IT Desk/i)).toBeInTheDocument();
    });

    // Switch to Internal Notes
    const notesTab = screen.getByRole("button", { name: /Internal Notes/i });
    await user.click(notesTab);

    await waitFor(() => {
      expect(screen.getByText(/OEM battery replacement part #BAT-994 ordered/i)).toBeInTheDocument();
      expect(screen.getByText(/Strictly visible to IT Staff and Administrators only/i)).toBeInTheDocument();
    });
  });

  it("allows posting an Internal Note", async () => {
    const user = userEvent.setup();
    const createNoteSpy = vi.spyOn(api, "createNote").mockResolvedValue({
      id: 2,
      ticketId: 101,
      content: "Called vendor for shipping estimate.",
      createdAt: "2026-09-19T08:00:00.000Z",
      author: {
        id: 2,
        fullName: "Michael Brown",
        role: "IT_STAFF",
      },
    });

    render(<StaffTicketDetail ticketId={101} onBack={onBackMock} />);

    // Switch to Internal Notes tab
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Internal Notes/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /Internal Notes/i }));

    const textarea = screen.getByPlaceholderText(/Add private investigation findings/i);
    await user.type(textarea, "Called vendor for shipping estimate.");

    const submitBtn = screen.getByRole("button", { name: /Add Internal Note/i });
    await user.click(submitBtn);

    expect(createNoteSpy).toHaveBeenCalledWith(101, "Called vendor for shipping estimate.");
    await waitFor(() => {
      expect(screen.getByText("Called vendor for shipping estimate.")).toBeInTheDocument();
    });
  });
});
