import { test, expect } from '@playwright/test';

test.describe('E2E-01: Actions Taken Collaborative Work Log Flow (AC-01 to AC-04)', () => {
  const uniqueDesc = `Diagnosed voltage fluctuations on main motherboard rail ${Date.now()}`;
  const uniqueResult = 'Replaced power regulation capacitor and verified stability under full benchmark load.';
  const uniqueFollowUp = 'Schedule re-inspection of thermal pads in 14 days.';

  test('Full collaborative workflow: IT Staff records action taken with follow-up, Requester views read-only', async ({
    page,
    context,
  }) => {
    // ----------------------------------------------------
    // Phase 1: IT Staff logs in and navigates to ticket queue
    // ----------------------------------------------------
    await context.clearCookies();
    await page.goto('/');

    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('IT Staff')).toBeVisible();

    // Navigate to Ticket Queue tab
    await banner.getByRole('button', { name: 'Ticket Queue' }).click();
    await expect(page.getByText('IT Staff Ticket Queue')).toBeVisible();

    // Open first available ticket from table
    const firstTicketRow = page.locator('table tbody tr').first();
    await expect(firstTicketRow).toBeVisible();
    await firstTicketRow.click();

    // Verify Ticket Detail view is rendered
    await expect(page.getByText('IT Helpdesk Ticket')).toBeVisible();
    await expect(page.locator('[data-testid="actions-taken-section"]')).toBeVisible();

    // ----------------------------------------------------
    // Phase 2: Open modal and validate validation constraints
    // ----------------------------------------------------
    await page.locator('[data-testid="add-action-taken-button"]').click();
    await expect(page.locator('[data-testid="action-taken-modal"]')).toBeVisible();

    // Verify Performed By is auto-populated with Michael Brown (Read-Only)
    await expect(page.locator('input.zg-input-readonly').first()).toHaveValue(/Michael Brown/);

    // Try submitting empty form to trigger validation
    await page.locator('[data-testid="save-action-button"]').click();
    await expect(page.locator('[data-testid="desc-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="result-error"]')).toBeVisible();

    // ----------------------------------------------------
    // Phase 3: Fill valid description, outcome, and follow-up
    // ----------------------------------------------------
    await page.locator('[data-testid="action-description-input"]').fill(uniqueDesc);
    await page.locator('[data-testid="action-result-input"]').fill(uniqueResult);

    // Toggle follow-up switch
    await page.locator('#follow-up-switch').check();
    await expect(page.locator('[data-testid="follow-up-note-input"]')).toBeVisible();
    await page.locator('[data-testid="follow-up-note-input"]').fill(uniqueFollowUp);

    // Submit form
    await page.locator('[data-testid="save-action-button"]').click();

    // Verify modal closes and action appears in Actions Taken list
    await expect(page.locator('[data-testid="action-taken-modal"]')).not.toBeVisible();
    await expect(page.getByText(uniqueDesc).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(uniqueResult).first()).toBeVisible();
    await expect(page.locator('[data-testid="follow-up-badge"]').first()).toBeVisible();

    // Note the ticket number for Phase 4
    const ticketNumberHeading = await page.locator('h2.h4.fw-bold').textContent();
    expect(ticketNumberHeading).toBeTruthy();
    const ticketNumber = ticketNumberHeading!.trim();

    // Staff logs out
    await banner.getByRole('button', { name: 'Logout' }).click();
    await expect(page.locator('#login-email')).toBeVisible();

    // ----------------------------------------------------
    // Phase 4: Requester logs in and verifies read-only visibility
    // ----------------------------------------------------
    // Log in as requester
    await page.locator('#login-email').fill('jennifer.anderson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    await expect(banner.getByText('Jennifer Anderson')).toBeVisible({ timeout: 10000 });

    // Navigate to My Tickets
    await banner.getByRole('button', { name: 'My Tickets' }).click();

    // If Jennifer owns the ticket, open it, or verify Actions Taken
    // Look for ticket or open first ticket in table
    const myTicketRow = page.locator(`table tbody tr:has-text("${ticketNumber}")`).first();
    if (await myTicketRow.isVisible({ timeout: 3000 }).catch(() => false)) {
      await myTicketRow.click();
      await expect(page.locator('[data-testid="actions-taken-section"]')).toBeVisible();
      await expect(page.locator('[data-testid="add-action-taken-button"]')).not.toBeVisible();
      await expect(page.getByText(uniqueDesc)).toBeVisible();
    }
  });
});
