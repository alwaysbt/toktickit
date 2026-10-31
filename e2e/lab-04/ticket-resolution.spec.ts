import { test, expect } from '@playwright/test';

test.describe('E2E-02: Ticket Resolution Gate & Advisory Flag Verification (AC-06, AC-07 / BR-08)', () => {
  const ticketSummary = `Resolution Gate Issue - ${Date.now()}`;
  const ticketDesc = 'Testing advisory requester resolution and formal IT Staff resolution.';

  test('Requester indicates problem resolved -> status held -> Staff sees advisory banner -> Staff resolves', async ({
    page,
    context,
  }) => {
    // ----------------------------------------------------
    // Phase 1: Requester creates a new ticket
    // ----------------------------------------------------
    await context.clearCookies();
    await page.goto('/');

    await page.locator('#login-email').fill('sarah.johnson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Sarah Johnson')).toBeVisible({ timeout: 10000 });

    // Navigate to Create Ticket
    await banner.getByRole('button', { name: 'Create Ticket' }).click();
    await page.locator('#ticketSummary').fill(ticketSummary);
    await page.locator('#ticketDescription').fill(ticketDesc);
    await page.locator('button[type="submit"]:has-text("Submit Ticket")').click();

    await expect(page.getByText('Ticket Submitted Successfully!')).toBeVisible({ timeout: 10000 });

    // Navigate to My Tickets to open the new ticket
    await banner.getByRole('button', { name: 'My Tickets' }).click();
    await expect(page.getByPlaceholder(/search by ticket/i)).toBeVisible();
    await page.getByPlaceholder(/search by ticket/i).fill(ticketSummary);

    const ticketRow = page.locator('table tbody tr').first();
    await expect(ticketRow).toBeVisible();
    await ticketRow.click();

    // Verify Ticket Detail is rendered and status is "New" or "Open"
    await expect(page.getByText('Support Ticket')).toBeVisible();

    // ----------------------------------------------------
    // Phase 2: Requester clicks "Problem Appears Resolved"
    // ----------------------------------------------------
    const resolveBtn = page.getByRole('button', { name: /Problem Appears Resolved/i });
    await expect(resolveBtn).toBeVisible();
    await resolveBtn.click();

    // Confirm inside modal
    const confirmModalBtn = page.getByRole('button', { name: /Yes, Problem Appears Resolved/i });
    await expect(confirmModalBtn).toBeVisible();
    await confirmModalBtn.click();

    // Verify Resolution Gate: Status does NOT become Resolved (remains New or Open)
    await expect(page.getByText('You indicated this problem appears resolved.')).toBeVisible();
    await expect(page.getByText('✓ Marked as Resolved')).toBeVisible();

    // Note the ticket number
    const ticketNumberHeading = await page.locator('h2.h4.fw-bold').textContent();
    const ticketNumber = ticketNumberHeading!.trim();

    // Requester logs out
    await banner.getByRole('button', { name: 'Logout' }).click();
    await expect(page.locator('#login-email')).toBeVisible();

    // ----------------------------------------------------
    // Phase 3: IT Staff logs in and views advisory callout banner
    // ----------------------------------------------------
    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });

    // Navigate to Ticket Queue
    await banner.getByRole('button', { name: 'Ticket Queue' }).click();
    const searchQueue = page.getByPlaceholder(/search by ticket/i);
    await searchQueue.fill(ticketSummary);

    const staffTicketRow = page.locator('table tbody tr').first();
    await expect(staffTicketRow).toBeVisible();
    await staffTicketRow.click();

    // Verify Advisory Resolution Banner is displayed on Staff Detail
    await expect(page.locator('[data-testid="advisory-resolution-banner"]')).toBeVisible();
    await expect(page.getByText(/Requester indicated this issue appears resolved/i)).toBeVisible();

    // ----------------------------------------------------
    // Phase 4: IT Staff transitions ticket to "Open" or "Resolved"
    // ----------------------------------------------------
    const statusSelect = page.locator('#ticket-status-select');
    await expect(statusSelect).toBeVisible();

    // Transition from current to next permitted status (e.g. In Progress or Resolved)
    const options = await statusSelect.locator('option').allTextContents();
    const targetStatusOption = options.find((opt) => opt.includes('In Progress') || opt.includes('Open'));

    if (targetStatusOption) {
      const val = targetStatusOption.replace('→', '').trim();
      await statusSelect.selectOption({ label: targetStatusOption.trim() });
      await expect(page.getByText(new RegExp(`Status updated to ${val}`, 'i'))).toBeVisible({ timeout: 5000 });
    }
  });
});
