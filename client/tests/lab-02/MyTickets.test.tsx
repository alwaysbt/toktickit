import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../src/App";
import * as api from "../../src/api";

const mockRequesters = [
  {
    id: 1,
    name: "Jennifer Anderson",
    email: "jennifer.anderson@example.com",
    department: "Marketing",
    isActive: true,
  },
];

const mockCategories = [
  { id: 1, name: "Account and Access" },
  { id: 2, name: "Hardware" },
];

const mockTicketsResponse: api.PaginatedTickets = {
  data: [
    {
      id: 1,
      ticketNumber: "TKT-2026-000101",
      requesterId: 1,
      categoryId: 2,
      relatedSystemId: 6,
      summary: "Laptop battery drains quickly",
      description: "Detailed description of problem.",
      requestedPriority: "HIGH",
      currentStatus: "New",
      category: { id: 2, name: "Hardware" },
      relatedSystem: { id: 6, name: "Corporate Laptop", isActive: true },
      attachmentCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 2,
      ticketNumber: "TKT-2026-000102",
      requesterId: 1,
      categoryId: 1,
      relatedSystemId: 3,
      summary: "VPN credentials expired",
      description: "Need password reset for VPN.",
      requestedPriority: "MEDIUM",
      currentStatus: "In Progress",
      category: { id: 1, name: "Account and Access" },
      relatedSystem: { id: 3, name: "VPN", isActive: true },
      attachmentCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  pagination: {
    total: 2,
    page: 1,
    pageSize: 8,
    totalPages: 1,
  },
};

describe("My Tickets Dashboard & Filtering (UI-04, UI-05 / AC-06, AC-07)", () => {
  beforeEach(() => {
    localStorage.setItem(
      "toktickit_current_requester",
      JSON.stringify(mockRequesters[0])
    );
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchRequesters").mockResolvedValue(mockRequesters);
    vi.spyOn(api, "fetchCategories").mockResolvedValue(mockCategories);
    vi.spyOn(api, "fetchTickets").mockResolvedValue(mockTicketsResponse);
  });

  it("UI-04 / AC-06: renders the ticket list table with columns, values, and badges", async () => {
    render(<App />);

    // 1. Check My Tickets heading
    expect(screen.getByRole("heading", { name: "My Tickets" })).toBeInTheDocument();

    // 2. Wait for tickets to load and verify rows in table
    await waitFor(() => {
      expect(screen.getByText("TKT-2026-000101")).toBeInTheDocument();
      expect(screen.getByText("Laptop battery drains quickly")).toBeInTheDocument();
      expect(screen.getByText("TKT-2026-000102")).toBeInTheDocument();
      expect(screen.getByText("VPN credentials expired")).toBeInTheDocument();
    });

    const table = screen.getByRole("table");
    expect(within(table).getByText("HIGH")).toBeInTheDocument();
    expect(within(table).getByText("MEDIUM")).toBeInTheDocument();
    expect(within(table).getByText("New")).toBeInTheDocument();
    expect(within(table).getByText("In Progress")).toBeInTheDocument();

    // 4. Verify pagination footer info using textContent helper
    expect(
      screen.getByText((_content, element) => {
        return element?.textContent?.trim() === "Showing 1 to 2 of 2 tickets";
      })
    ).toBeInTheDocument();
  });

  it("UI-05 / AC-07: search input and filter dropdowns trigger query updates", async () => {
    const fetchTicketsSpy = vi.spyOn(api, "fetchTickets").mockResolvedValue({
      data: [mockTicketsResponse.data[0]],
      pagination: { total: 1, page: 1, pageSize: 8, totalPages: 1 },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("TKT-2026-000101")).toBeInTheDocument();
    });

    // Type into search box
    const searchInput = screen.getByPlaceholderText(/Search by ticket number or summary/i);
    await userEvent.type(searchInput, "battery");

    await waitFor(() => {
      expect(fetchTicketsSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          search: "battery",
          requesterId: 1,
        })
      );
    });

    // Select Priority Filter
    const prioritySelect = screen.getByLabelText(/Priority Filter/i);
    await userEvent.selectOptions(prioritySelect, "HIGH");

    await waitFor(() => {
      expect(fetchTicketsSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          requestedPriority: "HIGH",
          requesterId: 1,
        })
      );
    });
  });
});
