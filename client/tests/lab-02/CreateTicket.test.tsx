import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

const mockSystems = [
  { id: 1, name: "Email", isActive: true },
  { id: 6, name: "Corporate Laptop", isActive: true },
];

describe("Create Ticket Screen & Validation (UI-02, UI-03, UI-07)", () => {
  beforeEach(() => {
    localStorage.setItem(
      "toktickit_current_requester",
      JSON.stringify(mockRequesters[0])
    );
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchRequesters").mockResolvedValue(mockRequesters);
    vi.spyOn(api, "fetchCategories").mockResolvedValue(mockCategories);
    vi.spyOn(api, "fetchRelatedSystems").mockResolvedValue(mockSystems);
  });

  it("UI-02 / AC-04: shows field-level validation errors when submitting an empty form", async () => {
    const createSpy = vi.spyOn(api, "createTicket");
    render(<App />);

    // 1. Navigate to Create Ticket tab
    const createNavBtn = screen.getByRole("button", { name: "Create Ticket" });
    await userEvent.click(createNavBtn);

    // 2. Wait for Create Ticket form to render
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Create IT Support Ticket/i })).toBeInTheDocument();
    });

    // 3. Click Submit without filling Summary or Description
    const submitBtn = screen.getByRole("button", { name: /Submit Ticket/i });
    await userEvent.click(submitBtn);

    // 4. Validation errors should appear directly under the inputs
    await waitFor(() => {
      expect(screen.getByText(/Ticket Summary is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Description is required/i)).toBeInTheDocument();
    });

    // 5. API should not have been called
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("UI-03 / AC-03: creates a ticket successfully and displays confirmation with official ticket number", async () => {
    const mockCreatedTicket: api.Ticket = {
      id: 1,
      ticketNumber: "TKT-2026-000123",
      requesterId: 1,
      categoryId: 2,
      relatedSystemId: 6,
      requestedPriority: "HIGH",
      currentStatus: "New",
      summary: "Laptop battery drains quickly",
      description: "Detailed description of the hardware problem with my laptop.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(api, "createTicket").mockResolvedValue(mockCreatedTicket);

    render(<App />);

    const createNavBtn = screen.getByRole("button", { name: "Create Ticket" });
    await userEvent.click(createNavBtn);

    await waitFor(() => {
      expect(screen.getByLabelText(/Ticket Summary/i)).toBeInTheDocument();
    });

    // Fill form
    await userEvent.type(screen.getByLabelText(/Ticket Summary/i), "Laptop battery drains quickly");
    await userEvent.type(
      screen.getByLabelText(/Detailed Description/i),
      "Detailed description of the hardware problem with my laptop."
    );

    const submitBtn = screen.getByRole("button", { name: /Submit Ticket/i });
    await userEvent.click(submitBtn);

    // Confirmation banner displays official Ticket Number
    await waitFor(() => {
      expect(screen.getByText("TKT-2026-000123")).toBeInTheDocument();
      expect(screen.getByText(/Ticket Submitted Successfully!/i)).toBeInTheDocument();
    });
  });

  it("UI-07 / AC-11: preserves entered form values when API submission fails", async () => {
    vi.spyOn(api, "createTicket").mockRejectedValue(
      new Error("Database connection lost")
    );

    render(<App />);

    const createNavBtn = screen.getByRole("button", { name: "Create Ticket" });
    await userEvent.click(createNavBtn);

    await waitFor(() => {
      expect(screen.getByLabelText(/Ticket Summary/i)).toBeInTheDocument();
    });

    const summaryInput = screen.getByLabelText(/Ticket Summary/i) as HTMLInputElement;
    const descInput = screen.getByLabelText(/Detailed Description/i) as HTMLTextAreaElement;

    await userEvent.type(summaryInput, "Network drops during Zoom call");
    await userEvent.type(descInput, "Whenever I start a video meeting on Zoom the connection drops.");

    const submitBtn = screen.getByRole("button", { name: /Submit Ticket/i });
    await userEvent.click(submitBtn);

    // API error is shown
    await waitFor(() => {
      expect(screen.getByText(/Submission Error:/i)).toBeInTheDocument();
      expect(screen.getByText(/Database connection lost/i)).toBeInTheDocument();
    });

    // Entered inputs are still preserved
    expect(summaryInput.value).toBe("Network drops during Zoom call");
    expect(descInput.value).toBe("Whenever I start a video meeting on Zoom the connection drops.");
  });
});
