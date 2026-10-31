import { test, expect } from '@playwright/test';

test.describe('E2E-03: Role Dashboards & Metric Drill-Downs (AC-09, AC-10, AC-11 / FR-10 to FR-14)', () => {
  test('Requester Dashboard metrics and drill-down into filtered My Tickets', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');

    await page.locator('#login-email').fill('sarah.johnson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Sarah Johnson')).toBeVisible({ timeout: 10000 });

    // Navigate to Dashboard tab
    await banner.getByRole('button', { name: 'Dashboard' }).click();
    await expect(page.locator('[data-testid="requester-dashboard"]')).toBeVisible();

    // Verify 5 metric cards exist
    await expect(page.locator('[data-testid="metric-open-tickets"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-in-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-waiting"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-resolved"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-closed"]')).toBeVisible();

    // Drill-down: Click "In Progress" card
    await page.locator('[data-testid="metric-in-progress"]').click();

    // Should navigate to My Tickets with status filter applied
    await expect(page.getByRole('heading', { name: 'My Tickets' })).toBeVisible();
  });

  test('IT Staff Dashboard operational counters and drill-down into Queue', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');

    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });

    // Navigate to Dashboard tab
    await banner.getByRole('button', { name: 'Dashboard' }).click();
    await expect(page.locator('[data-testid="staff-dashboard"]')).toBeVisible();

    // Verify 4 operational metric cards
    await expect(page.locator('[data-testid="metric-unassigned"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-my-assigned"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-waiting-requester"]')).toBeVisible();
    await expect(page.locator('[data-testid="metric-critical"]')).toBeVisible();

    // Verify recent queue activity table
    await expect(page.getByText('Recent Queue Activity')).toBeVisible();

    // Verify IT Staff does NOT see Admin User Metrics card
    await expect(page.locator('[data-testid="admin-user-metrics-card"]')).not.toBeVisible();

    // Drill-down: Click "Unassigned Tickets"
    await page.locator('[data-testid="metric-unassigned"]').click();
    await expect(page.getByText('IT Staff Ticket Queue')).toBeVisible();
  });

  test('Administrator Dashboard displays System User Overview and navigates to User Management', async ({
    page,
    context,
  }) => {
    await context.clearCookies();
    await page.goto('/');

    await page.locator('#login-email').fill('alex.thompson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Alex Thompson')).toBeVisible({ timeout: 10000 });

    // Navigate to Dashboard tab
    await banner.getByRole('button', { name: 'Dashboard' }).click();
    await expect(page.locator('[data-testid="staff-dashboard"]')).toBeVisible();

    // Verify Admin System User Overview is visible
    const adminCard = page.locator('[data-testid="admin-user-metrics-card"]');
    await expect(adminCard).toBeVisible();
    await expect(adminCard.getByText('Total Users')).toBeVisible();
    await expect(adminCard.getByText('Active Staff')).toBeVisible();
    await expect(adminCard.getByText('Requesters')).toBeVisible();

    // Click "Manage →"
    await adminCard.getByRole('button', { name: /Manage →/i }).click();
    await expect(page.getByRole('heading', { name: /User Accounts/i })).toBeVisible();
  });
});
