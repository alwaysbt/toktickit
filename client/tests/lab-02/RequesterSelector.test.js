import { jsx as _jsx } from "react/jsx-runtime";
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
    {
        id: 2,
        name: "Michael Brown",
        email: "michael.brown@example.com",
        department: "Engineering",
        isActive: true,
    },
];
describe("Development Requester Context & Selection UI (UI-01 / AC-01)", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
    });
    it("opens selector when no requester is selected and updates context on selection", async () => {
        vi.spyOn(api, "fetchRequesters").mockResolvedValue(mockRequesters);
        render(_jsx(App, {}));
        // 1. Selector Modal heading should appear
        await waitFor(() => {
            expect(screen.getByRole("heading", { name: /Select Development Requester/i })).toBeInTheDocument();
        });
        // 2. Explanatory note and testing banner should be present
        expect(screen.getByText(/Choose a development requester to simulate the current requester context for Lab 2/i)).toBeInTheDocument();
        // 3. Dropdown should list active requesters
        const select = screen.getByLabelText(/Development Requester/i);
        expect(select).toBeInTheDocument();
        // 4. Select Michael Brown
        await userEvent.selectOptions(select, "2");
        // 5. Click Continue
        const continueBtn = screen.getByRole("button", { name: /Continue/i });
        await userEvent.click(continueBtn);
        // 6. Header badge should now display Michael Brown
        await waitFor(() => {
            const match = screen.getAllByText(/Michael Brown/i);
            expect(match.length).toBeGreaterThanOrEqual(1);
            expect(screen.getAllByText(/Engineering/i).length).toBeGreaterThanOrEqual(1);
        });
        // 7. Clicking Change opens the selector modal again
        const changeBtn = screen.getByRole("button", { name: /Change/i });
        await userEvent.click(changeBtn);
        expect(screen.getByRole("heading", { name: /Select Development Requester/i })).toBeInTheDocument();
    });
});
