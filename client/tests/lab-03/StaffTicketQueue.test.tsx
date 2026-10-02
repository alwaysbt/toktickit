import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffTicketQueue } from "../../src/components/StaffTicketQueue";
import * as api from "../../src/api";
import type { PaginatedStaffTickets } from "../../src/types";

const mockStaffTicketsResponse: PaginatedStaffTickets = {
  items: [
    {
      id: 101,
      ticketNumber: "TKT-2026-000101",
      requesterId: 1,
      categoryId: 2,
      relatedSystemId: 6,
      summary: "Laptop battery drains quickly in library",
      description: "Battery discharges in 30 minutes.",
      requestedPriority: "MEDIUM",
      itPriority: "HIGH",
      currentStatus: "In Progress",
      requester: { id: 1, fullName: "Jennifer Anderson", email: "jennifer.anderson@toktickit.com" },
      owner: { id: 2, fullName: "Michael Brown", email: "michael.brown@toktickit.com" },
      category: "Hardware",
      relatedSystem: "Corporate Laptop",
      requesterResolved: false,
      createdAt: "2026-09-19T06:30:00.000Z",
      updatedAt: "2026-09-19T07:15:00.000Z",
    },
    {
      id: 102,
      ticketNumber: "TKT-2026-000102",
      requesterId: 3,
      categoryId: 1,
      relatedSystemId: 2,
      summary: "Cannot connect to campus Wi-Fi",
      description: "SSID eduroam fails to authenticate.",
      requestedPriority: "LOW",
      itPriority: "LOW",
      currentStatus: "New",
      requester: { id: 3, fullName: "Sarah Johnson", email: "sarah.johnson@toktickit.com" },
      owner: null,
      category: "Network",
      relatedSystem: "Campus Wi-Fi",
      requesterResolved: false,
      createdAt: "2026-09-19T08:00:00.000Z",
      updatedAt: "2026-09-19T08:00:00.000Z",
    },
  ],
  total: 2,
  page: 1,
  pageSize: 10,
  totalPages: 1,
};

describe("StaffTicketQueue Component Tests (UI-03 / AC-09, AC-22)", () => {
  const onSelectTicketMock = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchStaffTickets").mockResolvedValue(mockStaffTicketsResponse);
  });

  it("UI-03 / AC-09: renders desktop table with columns, priority badges, status badges, and owners", async () => {
    render(<StaffTicketQueue onSelectTicket={onSelectTicketMock} />);

    // 1. Check Queue heading
    expect(screen.getByRole("heading", { name: /IT Staff Ticket Queue/i })).toBeInTheDocument();

    // 2. Wait for tickets to load
    await waitFor(() => {
      expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("TKT-2026-000102").length).toBeGreaterThanOrEqual(1);
    });

    // 3. Verify Table Badges and Content
    const table = screen.getByRole("table");
    expect(within(table).getByText("TKT-2026-000101")).toBeInTheDocument();
    expect(within(table).getByText("Laptop battery drains quickly in library")).toBeInTheDocument();
    expect(within(table).getByText("High")).toBeInTheDocument();
    expect(within(table).getAllByText("Low").length).toBeGreaterThanOrEqual(1);
    expect(within(table).getByText("In Progress")).toBeInTheDocument();
    expect(within(table).getByText("New")).toBeInTheDocument();
    expect(within(table).getByText("Michael Brown")).toBeInTheDocument();
    expect(within(table).getByText("Unassigned")).toBeInTheDocument();

    // 4. Verify pagination count info
    expect(
      screen.getByText(
        (_content, element) =>
          element?.tagName.toLowerCase() === "span" &&
          element?.textContent?.trim() === "Showing 1 to 2 of 2 tickets"
      )
    ).toBeInTheDocument();
  });

  it("UI-03 / AC-09: search input and filter selects trigger query updates", async () => {
    const fetchSpy = vi.spyOn(api, "fetchStaffTickets").mockResolvedValue(mockStaffTicketsResponse);

    render(<StaffTicketQueue onSelectTicket={onSelectTicketMock} />);

    await waitFor(() => {
      expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
    });

    // 1. Type into search input
    const searchInput = screen.getByPlaceholderText(/Search by ticket number or summary/i);
    await userEvent.type(searchInput, "Wi-Fi");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          search: "Wi-Fi",
        })
      );
    });

    // 2. Filter by IT Priority
    const itPrioritySelect = screen.getByLabelText(/Filter by IT Priority/i);
    await userEvent.selectOptions(itPrioritySelect, "HIGH");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          itPriority: "HIGH",
        })
      );
    });

    // 3. Filter by Status
    const statusSelect = screen.getByLabelText(/Filter by Status/i);
    await userEvent.selectOptions(statusSelect, "In Progress");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "In Progress",
        })
      );
    });
  });

  it("UI-03 / AC-22: renders responsive stacked mobile card layout with required metadata", async () => {
    render(<StaffTicketQueue onSelectTicket={onSelectTicketMock} />);

    await waitFor(() => {
      expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
    });

    const mobileContainer = screen.getByTestId("mobile-ticket-cards");
    expect(mobileContainer).toBeInTheDocument();
    expect(within(mobileContainer).getByText("TKT-2026-000101")).toBeInTheDocument();
    expect(within(mobileContainer).getByText("TKT-2026-000102")).toBeInTheDocument();
    expect(within(mobileContainer).getByText("Michael Brown")).toBeInTheDocument();
  });

  it("calls onSelectTicket when a ticket row or Open button is clicked", async () => {
    render(<StaffTicketQueue onSelectTicket={onSelectTicketMock} />);

    await waitFor(() => {
      expect(screen.getAllByText("TKT-2026-000101").length).toBeGreaterThanOrEqual(1);
    });

    const openButtons = screen.getAllByRole("button", { name: /Open/i });
    await userEvent.click(openButtons[0]);

    expect(onSelectTicketMock).toHaveBeenCalledWith(101);
  });

  it("renders empty state when no tickets match filters", async () => {
    vi.spyOn(api, "fetchStaffTickets").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });

    render(<StaffTicketQueue onSelectTicket={onSelectTicketMock} />);

    expect(await screen.findByText(/No tickets in queue/i)).toBeInTheDocument();
  });
});
