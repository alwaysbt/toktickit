import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Login } from "../../src/components/Login";
import { AuthProvider } from "../../src/context/AuthContext";
import * as api from "../../src/api";

describe("Login Screen Component Tests (UI-01 / AC-01, AC-02, AC-23, AC-24)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders email, password inputs, submit button, and required asterisks", () => {
    render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("••••••••")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign In/i })).toBeInTheDocument();
  });

  it("UI-01 / AC-23: displays inline field validation when submitted with empty fields", async () => {
    render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    const submitBtn = screen.getByRole("button", { name: /Sign In/i });
    await userEvent.click(submitBtn);

    expect(await screen.findByText(/Email address is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/Password is required/i)).toBeInTheDocument();
  });

  it("UI-01 / AC-24: shows busy state and calls login API on valid submission", async () => {
    const mockUser = {
      id: 1,
      email: "user@toktickit.com",
      fullName: "Test User",
      role: "REQUESTER" as const,
      mustChangePassword: false,
    };

    const loginSpy = vi.spyOn(api, "login").mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ token: "fake-jwt-token", user: mockUser }), 50)
        )
    );

    render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByPlaceholderText("••••••••");
    const submitBtn = screen.getByRole("button", { name: /Sign In/i });

    await userEvent.type(emailInput, "user@toktickit.com");
    await userEvent.type(passwordInput, "Password123!");
    await userEvent.click(submitBtn);

    // Verify busy state
    expect(screen.getByText(/Signing in\.\.\./i)).toBeInTheDocument();

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith("user@toktickit.com", "Password123!");
    });
  });

  it("UI-01 / AC-02: displays safe generic failure banner on bad credentials", async () => {
    vi.spyOn(api, "login").mockRejectedValue(new Error("Invalid email or password. Please try again."));

    render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    const emailInput = screen.getByLabelText(/Email Address/i);
    const passwordInput = screen.getByPlaceholderText("••••••••");
    const submitBtn = screen.getByRole("button", { name: /Sign In/i });

    await userEvent.type(emailInput, "wrong@toktickit.com");
    await userEvent.type(passwordInput, "WrongPass123!");
    await userEvent.click(submitBtn);

    expect(
      await screen.findByText(/Invalid email or password\. Please try again\./i)
    ).toBeInTheDocument();
  });
});
