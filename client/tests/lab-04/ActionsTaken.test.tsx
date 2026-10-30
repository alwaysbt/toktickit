import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActionsTakenSection } from "../../src/components/ActionsTakenSection";
import * as api from "../../src/api";
import type { ActionTaken } from "../../src/types";

vi.mock("../../src/api", async () => {
  const actual = await vi.importActual<typeof import("../../src/api")>("../../src/api");
  return {
    ...actual,
    fetchActionsTaken: vi.fn(),
    createActionTaken: vi.fn(),
    updateActionTaken: vi.fn(),
  };
});

const mockActions: ActionTaken[] = [
  {
    id: 1,
    ticketId: 101,
    performedById: 2,
    performedBy: {
      id: 2,
      fullName: "Michael Brown",
      email: "michael.brown@toktickit.com",
      role: "IT_STAFF",
    },
    actionDateTime: "2026-10-30T08:00:00.000Z",
    actionDescription: "Ran battery diagnostic test using Dell Command | Monitor.",
    result: "Battery health reported as 'Poor', cycle count 840.",
    followUpRequired: true,
    followUpNote: "Order replacement battery OEM-5590 and schedule replacement.",
    attachmentNotes: "battery_diagnostic_report.pdf",
    createdAt: "2026-10-30T08:05:00.000Z",
    updatedAt: "2026-10-30T08:05:00.000Z",
  },
  {
    id: 2,
    ticketId: 101,
    performedById: 3,
    performedBy: {
      id: 3,
      fullName: "David Lee",
      email: "david.lee@toktickit.com",
      role: "IT_STAFF",
    },
    actionDateTime: "2026-10-30T09:30:00.000Z",
    actionDescription: "Received replacement battery package from vendor storage and inspected seals.",
    result: "Battery OEM-5590 in good physical condition and verified compatible.",
    followUpRequired: false,
    followUpNote: null,
    attachmentNotes: null,
    createdAt: "2026-10-30T09:32:00.000Z",
    updatedAt: "2026-10-30T09:32:00.000Z",
  },
];

describe("Lab 4 Actions Taken Component Tests (UI-01, UI-02, UI-03 / AC-01 to AC-04)", () => {
  const mockStaffUser = {
    id: 2,
    fullName: "Michael Brown",
    role: "IT_STAFF",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // UI-01 / AC-04: Staff View rendering
  it("UI-01: renders Actions Taken list and '+ Add Action Taken' button for IT Staff", () => {
    render(
      <ActionsTakenSection
        ticketId={101}
        initialActions={mockActions}
        canManage={true}
        currentUser={mockStaffUser}
      />
    );

    expect(screen.getByText("Actions Taken")).toBeInTheDocument();
    expect(screen.getByTestId("actions-count-badge")).toHaveTextContent("2");
    expect(screen.getByTestId("add-action-taken-button")).toBeInTheDocument();

    // Check actions rendered (use getAllByText as both table and mobile cards render)
    expect(
      screen.getAllByText("Ran battery diagnostic test using Dell Command | Monitor.").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("Received replacement battery package from vendor storage and inspected seals.").length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("⚠️ Follow-up").length).toBeGreaterThanOrEqual(1);
  });

  // UI-02 / AC-04: Requester View (read-only)
  it("UI-02: renders Actions Taken in read-only mode for Requester and hides add button", () => {
    render(
      <ActionsTakenSection
        ticketId={101}
        initialActions={mockActions}
        canManage={false}
        currentUser={null}
      />
    );

    expect(screen.getByText("Actions Taken")).toBeInTheDocument();
    expect(screen.getByText("(Work log recorded by IT operations)")).toBeInTheDocument();
    // Add button should NOT exist
    expect(screen.queryByTestId("add-action-taken-button")).not.toBeInTheDocument();
    // Edit buttons should NOT exist
    expect(screen.queryByTestId("edit-action-btn-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-action-btn-2")).not.toBeInTheDocument();

    // Requesters can still see the actions
    expect(
      screen.getAllByText("Ran battery diagnostic test using Dell Command | Monitor.").length
    ).toBeGreaterThanOrEqual(1);
  });

  // Empty state rendering
  it("renders empty state when no actions have been recorded", () => {
    render(
      <ActionsTakenSection
        ticketId={101}
        initialActions={[]}
        canManage={true}
        currentUser={mockStaffUser}
      />
    );

    expect(screen.getByTestId("actions-empty-state")).toBeInTheDocument();
    expect(screen.getByText("No actions have been recorded on this ticket yet.")).toBeInTheDocument();
  });

  // UI-03 / AC-02: Follow-up toggle and conditional validation
  it("UI-03: shows Follow-Up Note input when toggle is checked and validates as required", async () => {
    const user = userEvent.setup();
    render(
      <ActionsTakenSection
        ticketId={101}
        initialActions={mockActions}
        canManage={true}
        currentUser={mockStaffUser}
      />
    );

    // Open modal
    await user.click(screen.getByTestId("add-action-taken-button"));
    expect(screen.getByTestId("action-taken-modal")).toBeInTheDocument();

    // Follow-up note input should NOT be in the document initially
    expect(screen.queryByTestId("follow-up-note-input")).not.toBeInTheDocument();

    // Fill description and result
    await user.type(screen.getByTestId("action-description-input"), "Inspected laptop motherboard for water damage.");
    await user.type(screen.getByTestId("action-result-input"), "No corrosion found.");

    // Toggle follow-up
    await user.click(screen.getByTestId("follow-up-switch"));
    expect(screen.getByTestId("follow-up-note-input")).toBeInTheDocument();

    // Try submitting without follow-up note
    await user.click(screen.getByTestId("save-action-button"));

    // Validation error must appear
    expect(screen.getByTestId("follow-up-error")).toHaveTextContent(
      "A follow-up note is required when follow-up is needed."
    );
    expect(api.createActionTaken).not.toHaveBeenCalled();

    // Type follow-up note and submit
    await user.type(screen.getByTestId("follow-up-note-input"), "Schedule ultrasonic cleaning next week.");

    const newCreatedAction: ActionTaken = {
      id: 3,
      ticketId: 101,
      performedById: 2,
      performedBy: {
        id: 2,
        fullName: "Michael Brown",
        email: "michael.brown@toktickit.com",
        role: "IT_STAFF",
      },
      actionDateTime: new Date().toISOString(),
      actionDescription: "Inspected laptop motherboard for water damage.",
      result: "No corrosion found.",
      followUpRequired: true,
      followUpNote: "Schedule ultrasonic cleaning next week.",
      attachmentNotes: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    vi.mocked(api.createActionTaken).mockResolvedValueOnce(newCreatedAction);

    await user.click(screen.getByTestId("save-action-button"));

    await waitFor(() => {
      expect(api.createActionTaken).toHaveBeenCalledWith(101, {
        actionDescription: "Inspected laptop motherboard for water damage.",
        result: "No corrosion found.",
        followUpRequired: true,
        followUpNote: "Schedule ultrasonic cleaning next week.",
        attachmentNotes: null,
      });
    });

    // Modal should close and new action appears in list
    await waitFor(() => {
      expect(screen.queryByTestId("action-taken-modal")).not.toBeInTheDocument();
      expect(
        screen.getAllByText("Inspected laptop motherboard for water damage.").length
      ).toBeGreaterThanOrEqual(1);
      expect(screen.getByTestId("actions-count-badge")).toHaveTextContent("3");
    });
  });

  // Form field length validation
  it("rejects description shorter than 5 chars or result shorter than 3 chars", async () => {
    const user = userEvent.setup();
    render(
      <ActionsTakenSection
        ticketId={101}
        initialActions={mockActions}
        canManage={true}
        currentUser={mockStaffUser}
      />
    );

    await user.click(screen.getByTestId("add-action-taken-button"));

    await user.type(screen.getByTestId("action-description-input"), "Test"); // 4 chars
    await user.type(screen.getByTestId("action-result-input"), "Ok"); // 2 chars
    await user.click(screen.getByTestId("save-action-button"));

    expect(screen.getByTestId("desc-error")).toHaveTextContent(
      "Action description must be at least 5 characters."
    );
    expect(screen.getByTestId("result-error")).toHaveTextContent(
      "Action result must be at least 3 characters."
    );
    expect(api.createActionTaken).not.toHaveBeenCalled();
  });
});
