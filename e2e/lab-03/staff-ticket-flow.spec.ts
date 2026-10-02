import { test, expect } from '@playwright/test';

test.describe('E2E-02: IT Staff Ticket Queue & Operational Lifecycle Flow', () => {
  const ticketSummary = `E2E Network Gateway Issue - ${Date.now()}`;
  const ticketDesc = 'Experiencing intermittent gateway drops on the campus building 4 subnet.';

  test('Complete End-to-End Triage, Ownership, Notes, Comments, and Resolution Flow', async ({
    page,
    context,
  }) => {
    // ----------------------------------------------------
    // Phase 1: Requester creates a new ticket
    // ----------------------------------------------------
    await context.clearCookies();
    await page.goto('/');

    // Login as Requester (Emily Davis)
    await page.locator('#login-email').fill('emily.davis@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Emily Davis')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('Requester')).toBeVisible();

    // Navigate to Create Ticket tab
    await banner.getByRole('button', { name: 'Create Ticket' }).click();

    // Fill form fields using exact input IDs
    await page.locator('#ticketSummary').fill(ticketSummary);
    await page.locator('#ticketDescription').fill(ticketDesc);

    // Submit ticket
    await page.locator('button[type="submit"]:has-text("Submit Ticket")').click();

    // Verify success confirmation card
    await expect(page.getByText('Ticket Submitted Successfully!')).toBeVisible({ timeout: 10000 });

    // Requester logs out
    await banner.getByRole('button', { name: 'Logout' }).click();
    await expect(page.locator('#login-email')).toBeVisible();

    // ----------------------------------------------------
    // Phase 2: IT Staff logs in, triages queue, claims ticket, updates priority and status
    // ----------------------------------------------------
    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('IT Staff')).toBeVisible();

    // Should land directly on Staff Ticket Queue
    await expect(page.getByText('IT Staff Ticket Queue')).toBeVisible();

    // Search for the newly created ticket by summary
    const searchInput = page.getByPlaceholder(/search by ticket/i);
    await searchInput.fill(ticketSummary);

    // Click to open the ticket detail
    const ticketRow = page.getByText(ticketSummary).first();
    await expect(ticketRow).toBeVisible({ timeout: 10000 });
    await ticketRow.click();

    // Verify Staff Ticket Detail view opens
    await expect(page.getByText('IT Helpdesk Ticket')).toBeVisible();
    await expect(page.getByText(ticketSummary)).toBeVisible();

    // Claim Ticket Ownership
    const claimBtn = page.getByRole('button', { name: 'Claim Ticket' });
    if (await claimBtn.isVisible()) {
      await claimBtn.click();
      await expect(page.getByText(/ticket claimed successfully/i)).toBeVisible({ timeout: 5000 });
    }

    // Update IT Priority to HIGH
    const prioritySelect = page.locator('#it-priority-select');
    await prioritySelect.selectOption('HIGH');
    await expect(page.getByText(/it priority updated successfully/i)).toBeVisible({ timeout: 5000 });

    // Advance Status: New -> Open
    const statusSelect = page.locator('#ticket-status-select');
    await statusSelect.selectOption('Open');
    await expect(page.getByText(/status updated to open/i)).toBeVisible({ timeout: 5000 });

    // Advance Status: Open -> In Progress
    await statusSelect.selectOption('In Progress');
    await expect(page.getByText(/status updated to in progress/i)).toBeVisible({ timeout: 5000 });

    // ----------------------------------------------------
    // Phase 3: Add Private Internal Note & Public Comment
    // ----------------------------------------------------
    // Add Internal Note
    await page.getByRole('button', { name: /internal notes/i }).click();
    await expect(page.getByText(/strictly visible to it staff and administrators only/i)).toBeVisible();

    const noteInput = page.locator('#internal-note-input');
    await noteInput.fill('E2E Diagnostic: Gateway MAC table overflow cleared on core switch.');
    await page.getByRole('button', { name: 'Add Internal Note' }).click();
    await expect(page.getByText('E2E Diagnostic: Gateway MAC table overflow cleared on core switch.')).toBeVisible({ timeout: 5000 });

    // Add Public Comment
    await page.getByRole('button', { name: /public comments/i }).click();
    const commentInput = page.locator('#public-comment-input');
    await commentInput.fill('E2E Support: The network switch configuration was restored. Please test.');
    await page.getByRole('button', { name: 'Post Public Comment' }).click();
    await expect(page.getByText('E2E Support: The network switch configuration was restored. Please test.')).toBeVisible({ timeout: 5000 });

    // Staff logs out
    await banner.getByRole('button', { name: 'Logout' }).click();
    await expect(page.locator('#login-email')).toBeVisible();

    // ----------------------------------------------------
    // Phase 4: Requester verifies public comment, confirms resolution
    // ----------------------------------------------------
    await page.locator('#login-email').fill('emily.davis@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    await expect(banner.getByText('Emily Davis')).toBeVisible({ timeout: 10000 });

    // Open ticket in My Tickets
    await page.getByText(ticketSummary).first().click();
    await expect(page.getByText('Support Ticket')).toBeVisible({ timeout: 10000 });

    // Switch to Public Comments tab
    await page.getByRole('button', { name: /public comments/i }).click();
    await expect(page.getByText('E2E Support: The network switch configuration was restored. Please test.')).toBeVisible();

    // Verify Internal Note is NOT displayed anywhere
    await expect(page.getByText('Gateway MAC table overflow')).not.toBeVisible();

    // Indicate "Problem Appears Resolved"
    const resolveIntentBtn = page.getByRole('button', { name: 'Problem Appears Resolved' });
    await resolveIntentBtn.click();

    // Confirm in modal
    await page.getByRole('button', { name: 'Yes, Problem Appears Resolved' }).click();
    await expect(page.getByText(/you indicated this problem appears resolved/i)).toBeVisible({ timeout: 5000 });

    // Requester logs out
    await banner.getByRole('button', { name: 'Logout' }).click();

    // ----------------------------------------------------
    // Phase 5: IT Staff sees resolution indicator and formally marks Resolved
    // ----------------------------------------------------
    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });
    await page.getByText(ticketSummary).first().click();

    // Verify Requester Resolution Callout is shown to IT Staff
    await expect(page.getByText('Requester indicated this issue appears resolved.')).toBeVisible();

    // Formally update status to Resolved
    await page.locator('#ticket-status-select').selectOption('Resolved');

    // Confirm transition modal
    await page.getByRole('button', { name: /confirm/i }).click();
    await expect(page.getByText(/status updated to resolved/i)).toBeVisible({ timeout: 5000 });
  });
});
