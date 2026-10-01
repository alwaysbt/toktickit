import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UserManagement } from "../../src/components/UserManagement";
import * as api from "../../src/api";
import type { AdminUser } from "../../src/types";

// Mock AuthContext with logged in Administrator (ID 1)
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "alex.thompson@toktickit.com",
      fullName: "Alex Thompson",
      role: "ADMINISTRATOR",
      mustChangePassword: false,
    },
    token: "fake-admin-token",
  }),
}));

const mockUsers: AdminUser[] = [
  {
    id: 1,
    fullName: "Alex Thompson",
    email: "alex.thompson@toktickit.com",
    role: "ADMINISTRATOR",
    isActive: true,
    mustChangePassword: false,
    createdAt: "2026-09-18T00:00:00.000Z",
  },
  {
    id: 2,
    fullName: "Michael Brown",
    email: "michael.brown@toktickit.com",
    role: "IT_STAFF",
    isActive: true,
    mustChangePassword: false,
    createdAt: "2026-09-18T00:00:00.000Z",
  },
  {
    id: 3,
    fullName: "Jennifer Anderson",
    email: "jennifer.anderson@toktickit.com",
    role: "REQUESTER",
    isActive: false,
    mustChangePassword: false,
    createdAt: "2026-09-18T00:00:00.000Z",
  },
];

describe("UserManagement Component Tests (UI-06 / AC-15 to AC-20)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "fetchAdminUsers").mockResolvedValue([...mockUsers]);
  });

  it("UI-06 / AC-15: renders user accounts list with name, email, role, and status badges", async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText("User Accounts")).toBeInTheDocument();
      expect(screen.getByText("Alex Thompson")).toBeInTheDocument();
      expect(screen.getByText("Michael Brown")).toBeInTheDocument();
      expect(screen.getByText("Jennifer Anderson")).toBeInTheDocument();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
    });
  });

  it("UI-06 / AC-15: triggers search and role filter query updates", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(api, "fetchAdminUsers").mockResolvedValue([mockUsers[1]]);

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search by name or email/i)).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search by name or email/i);
    await user.type(searchInput, "Brown");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ search: "Brown" })
      );
    });

    const roleSelect = screen.getByRole("combobox");
    await user.selectOptions(roleSelect, "IT_STAFF");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ role: "IT_STAFF" })
      );
    });
  });

  it("UI-06 / AC-16: opens Create User modal, validates inputs, and provisions user", async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(api, "createAdminUser").mockResolvedValue({
      id: 4,
      fullName: "Kevin Patel",
      email: "kevin.patel@toktickit.com",
      role: "IT_STAFF",
      isActive: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /\+ Create User/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /\+ Create User/i }));

    expect(screen.getByText("Create New User")).toBeInTheDocument();

    // Fill form
    await user.type(screen.getByLabelText(/Full Name/i), "Kevin Patel");
    await user.type(screen.getByLabelText(/Email Address/i), "kevin.patel@toktickit.com");
    await user.selectOptions(screen.getByLabelText(/Role/i), "IT_STAFF");
    await user.type(screen.getByLabelText(/Initial Password/i), "InitialPass123!");

    // Submit
    const submitBtn = screen.getByRole("button", { name: /^Create User$/i });
    await user.click(submitBtn);

    expect(createSpy).toHaveBeenCalledWith({
      fullName: "Kevin Patel",
      email: "kevin.patel@toktickit.com",
      role: "IT_STAFF",
      isActive: true,
      initialPassword: "InitialPass123!",
    });
  });

  it("UI-06 / AC-18 / BR-16: disables deactivation when editing logged-in Administrator account (self-guard)", async () => {
    const user = userEvent.setup();
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText("Alex Thompson")).toBeInTheDocument();
    });

    // Click Edit on Alex Thompson (ID 1 = logged in user)
    const editButtons = screen.getAllByRole("button", { name: /Edit/i });
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Edit User: Alex Thompson")).toBeInTheDocument();
      // Check that Account Active toggle is disabled
      const activeCheckbox = screen.getByLabelText(/Account Active/i);
      expect(activeCheckbox).toBeDisabled();
      expect(screen.getByText(/You cannot deactivate your own account/i)).toBeInTheDocument();
    });
  });

  it("UI-06 / AC-19 / BR-17: protects last active administrator from role change or deactivation", async () => {
    const user = userEvent.setup();
    // Only 1 active admin in mockUsers (Alex Thompson)
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText("Alex Thompson")).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole("button", { name: /Edit/i });
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByLabelText(/Role/i)).toBeDisabled();
      expect(screen.getByLabelText(/Account Active/i)).toBeDisabled();
    });
  });

  it("UI-06 / AC-20 / BR-19: resets initial password inside edit modal", async () => {
    const user = userEvent.setup();
    const resetSpy = vi.spyOn(api, "resetUserPassword").mockResolvedValue({
      message: "Initial password successfully set. User must change password upon next login.",
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText("Michael Brown")).toBeInTheDocument();
    });

    // Click Edit on Michael Brown (ID 2)
    const editButtons = screen.getAllByRole("button", { name: /Edit/i });
    await user.click(editButtons[1]);

    await waitFor(() => {
      expect(screen.getByText("Edit User: Michael Brown")).toBeInTheDocument();
    });

    const pwInput = screen.getByPlaceholderText(/Enter new initial password/i);
    await user.type(pwInput, "NewTempPass123!");

    const setPassBtn = screen.getByRole("button", { name: /Set New Initial Password/i });
    await user.click(setPassBtn);

    expect(resetSpy).toHaveBeenCalledWith(2, "NewTempPass123!");
    await waitFor(() => {
      expect(screen.getByText(/Initial password successfully set/i)).toBeInTheDocument();
    });
  });
});
