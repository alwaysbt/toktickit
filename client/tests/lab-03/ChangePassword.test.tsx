import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChangePassword } from "../../src/components/ChangePassword";
import { AuthProvider } from "../../src/context/AuthContext";
import * as api from "../../src/api";

describe("ChangePassword Screen Component Tests (UI-02 / AC-03, AC-23, AC-24)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders current, new, and confirm password fields and complexity checklist", () => {
    render(
      <AuthProvider>
        <ChangePassword />
      </AuthProvider>
    );

    expect(screen.getByLabelText(/Current \(temporary\) Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^New Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm New Password/i)).toBeInTheDocument();
    expect(screen.getByText(/Password must:/i)).toBeInTheDocument();
    expect(screen.getByText(/Be at least 8 characters/i)).toBeInTheDocument();
  });

  it("UI-02 / AC-03: keeps submit disabled when password is weak or mismatched", async () => {
    render(
      <AuthProvider>
        <ChangePassword />
      </AuthProvider>
    );

    const submitBtn = screen.getByRole("button", { name: /Update Password & Continue/i });
    expect(submitBtn).toBeDisabled();

    const currentInput = screen.getByLabelText(/Current \(temporary\) Password/i);
    const newInput = screen.getByLabelText(/^New Password/i);
    const confirmInput = screen.getByLabelText(/Confirm New Password/i);

    // Weak password
    await userEvent.type(currentInput, "OldPass123!");
    await userEvent.type(newInput, "short");
    await userEvent.type(confirmInput, "short");
    expect(submitBtn).toBeDisabled();

    // Mismatched passwords
    await userEvent.clear(newInput);
    await userEvent.clear(confirmInput);
    await userEvent.type(newInput, "ValidPass123!");
    await userEvent.type(confirmInput, "DifferentPass123!");
    expect(submitBtn).toBeDisabled();
  });

  it("UI-02 / AC-24: enables submit when policy and match are satisfied, and calls changePassword", async () => {
    const mockUser = {
      id: 1,
      email: "user@toktickit.com",
      fullName: "Test User",
      role: "REQUESTER" as const,
      mustChangePassword: false,
    };

    const changeSpy = vi.spyOn(api, "changePassword").mockResolvedValue({
      message: "Password changed successfully",
      token: "new-token",
      user: mockUser,
    });

    render(
      <AuthProvider>
        <ChangePassword />
      </AuthProvider>
    );

    const currentInput = screen.getByLabelText(/Current \(temporary\) Password/i);
    const newInput = screen.getByLabelText(/^New Password/i);
    const confirmInput = screen.getByLabelText(/Confirm New Password/i);
    const submitBtn = screen.getByRole("button", { name: /Update Password & Continue/i });

    await userEvent.type(currentInput, "Temporary123!");
    await userEvent.type(newInput, "NewSecurePassword123!");
    await userEvent.type(confirmInput, "NewSecurePassword123!");

    // Button should now be enabled
    expect(submitBtn).not.toBeDisabled();
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(changeSpy).toHaveBeenCalledWith(
        "Temporary123!",
        "NewSecurePassword123!",
        "NewSecurePassword123!"
      );
    });
  });
});
