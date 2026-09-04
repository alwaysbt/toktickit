import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RequesterTicketDetail } from "../../src/components/RequesterTicketDetail";
import { RequesterProvider } from "../../src/context/RequesterContext";
import * as api from "../../src/api";
import type { Ticket, Attachment } from "../../src/types";

const mockRequester = {
  id: 1,
  name: "Jennifer Anderson",
  email: "jennifer.anderson@example.com",
  department: "Marketing",
  isActive: true,
};

const mockActiveAttachment: Attachment = {
  id: 101,
  ticketId: 1,
  originalName: "system_error.png",
  mimeType: "image/png",
  sizeBytes: 153600, // 150 KB
  isRemoved: false,
  createdAt: "2026-09-04T10:30:00.000Z",
};

const mockRemovedAttachment: Attachment = {
  id: 102,
  ticketId: 1,
  originalName: "old_log.pdf",
  mimeType: "application/pdf",
  sizeBytes: 2097152, // 2 MB
  isRemoved: true,
  removalReason: "Uploaded wrong diagnostic file",
  removedAt: "2026-09-04T12:00:00.000Z",
  createdAt: "2026-09-04T09:00:00.000Z",
};

const mockTicketDetail: Ticket = {
  id: 1,
  ticketNumber: "TKT-2026-000123",
  requesterId: 1,
  categoryId: 2,
  relatedSystemId: 6,
  summary: "Laptop battery drains quickly",
  description: "The laptop battery discharges completely within 45 minutes of standard usage.",
  requestedPriority: "HIGH",
  currentStatus: "New",
  category: { id: 2, name: "Hardware" },
  relatedSystem: { id: 6, name: "Corporate Laptop", isActive: true },
  requester: mockRequester,
  attachments: [mockActiveAttachment, mockRemovedAttachment],
  createdAt: "2026-09-04T08:00:00.000Z",
  updatedAt: "2026-09-04T12:00:00.000Z",
};

describe("Requester Ticket Detail & Attachment Management (UI-08, UI-09, UI-10 / AC-16, AC-17, AC-18, AC-19)", () => {
  beforeEach(() => {
    localStorage.setItem(
      "toktickit_current_requester",
      JSON.stringify(mockRequester)
    );
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchRequesters").mockResolvedValue([mockRequester]);
    vi.spyOn(api, "fetchTicketDetail").mockResolvedValue(mockTicketDetail);
  });

  it("UI-08 / AC-16: renders read-only ticket details, metadata grid, and breadcrumbs", async () => {
    const handleBack = vi.fn();

    render(
      <RequesterProvider>
        <RequesterTicketDetail ticketId={1} onBack={handleBack} />
      </RequesterProvider>
    );

    // Wait for ticket to load
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "TKT-2026-000123" })).toBeInTheDocument();
    });

    // Check read-only inputs
    const ticketNoInput = screen.getByDisplayValue("TKT-2026-000123");
    expect(ticketNoInput).toHaveAttribute("readonly");

    const categoryInput = screen.getByDisplayValue("Hardware");
    expect(categoryInput).toHaveAttribute("readonly");

    const systemInput = screen.getByDisplayValue("Corporate Laptop");
    expect(systemInput).toHaveAttribute("readonly");

    // Check summary and description
    expect(screen.getByText("Laptop battery drains quickly")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The laptop battery discharges completely within 45 minutes of standard usage."
      )
    ).toBeInTheDocument();

    // Check Back to My Tickets navigation
    const backBtn = screen.getByRole("button", { name: /Back to My Tickets/i });
    await userEvent.click(backBtn);
    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  it("UI-09 / AC-17, AC-18: renders active attachments, validates removal modal, and performs soft-removal", async () => {
    const removeAttachmentSpy = vi
      .spyOn(api, "removeAttachment")
      .mockResolvedValue({
        ...mockActiveAttachment,
        isRemoved: true,
        removalReason: "Accidental upload",
        removedAt: new Date().toISOString(),
      });

    render(
      <RequesterProvider>
        <RequesterTicketDetail ticketId={1} onBack={() => {}} />
      </RequesterProvider>
    );

    // Verify active attachment listed
    await waitFor(() => {
      expect(screen.getByText("system_error.png")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Download/i })).toBeInTheDocument();
    });

    // Click Remove button to open modal
    const removeBtn = screen.getByRole("button", { name: /Remove/i });
    await userEvent.click(removeBtn);

    // Verify modal is open
    expect(screen.getByRole("heading", { name: "Remove Attachment" })).toBeInTheDocument();
    const reasonTextarea = screen.getByPlaceholderText(/Provide a mandatory reason/i);

    // Try submitting without reason
    const confirmBtn = screen.getByRole("button", { name: "Confirm Removal" });
    await userEvent.click(confirmBtn);

    expect(
      screen.getByText("A removal reason of at least 3 characters is mandatory.")
    ).toBeInTheDocument();
    expect(removeAttachmentSpy).not.toHaveBeenCalled();

    // Type valid reason and confirm
    await userEvent.type(reasonTextarea, "Accidental duplicate upload");
    await userEvent.click(confirmBtn);

    await waitFor(() => {
      expect(removeAttachmentSpy).toHaveBeenCalledWith(
        101,
        1,
        "Accidental duplicate upload"
      );
    });
  });

  it("UI-10 / AC-18, AC-19: renders removed attachment audit history with disabled download", async () => {
    render(
      <RequesterProvider>
        <RequesterTicketDetail ticketId={1} onBack={() => {}} />
      </RequesterProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("old_log.pdf")).toBeInTheDocument();
    });

    // Verify removed reason in audit log
    expect(screen.getByText(/"Uploaded wrong diagnostic file"/i)).toBeInTheDocument();

    // Verify download is disabled
    const disabledDownloadBtn = screen.getByRole("button", {
      name: "Download Unavailable",
    });
    expect(disabledDownloadBtn).toBeDisabled();
  });

  it("AC-20: displays Access Denied when cross-requester access returns 403 Forbidden", async () => {
    vi.spyOn(api, "fetchTicketDetail").mockRejectedValue(
      new Error("Access denied. You do not have permission to view tickets owned by another requester.")
    );

    render(
      <RequesterProvider>
        <RequesterTicketDetail ticketId={99} onBack={() => {}} />
      </RequesterProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Access Denied" })).toBeInTheDocument();
      expect(
        screen.getByText(/You do not have permission to view or manage tickets owned by another requester/i)
      ).toBeInTheDocument();
    });
  });
});
