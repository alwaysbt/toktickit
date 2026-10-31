import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 820, height: 1080 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Automated Screenshot Evidence Capture for Lab 4', () => {
  test.beforeAll(async () => {
    const dirs = [
      'artifacts/lab-04/screenshots/actions-taken',
      'artifacts/lab-04/screenshots/ticket-workflow',
      'artifacts/lab-04/screenshots/dashboards',
    ];
    for (const d of dirs) {
      fs.mkdirSync(path.resolve(d), { recursive: true });
    }
  });

  // 1. Dashboards Responsive Evidence
  for (const vp of viewports) {
    test(`Capture Requester Dashboard - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await page.locator('#login-email').fill('sarah.johnson@toktickit.com');
      await page.locator('#login-password').fill('Password123!');
      await page.locator('button[type="submit"]').click();

      const banner = page.getByRole('banner');
      await expect(banner.getByText('Sarah Johnson')).toBeVisible({ timeout: 10000 });

      // Navigate to Dashboard
      await banner.getByRole('button', { name: 'Dashboard' }).click();
      await expect(page.locator('[data-testid="requester-dashboard"]')).toBeVisible();

      await page.screenshot({
        path: `artifacts/lab-04/screenshots/dashboards/requester-dashboard-${vp.name}.png`,
        fullPage: true,
      });
    });

    test(`Capture Staff Dashboard - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await page.locator('#login-email').fill('michael.brown@toktickit.com');
      await page.locator('#login-password').fill('Password123!');
      await page.locator('button[type="submit"]').click();

      const banner = page.getByRole('banner');
      await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });

      // Navigate to Dashboard
      await banner.getByRole('button', { name: 'Dashboard' }).click();
      await expect(page.locator('[data-testid="staff-dashboard"]')).toBeVisible();

      await page.screenshot({
        path: `artifacts/lab-04/screenshots/dashboards/staff-dashboard-${vp.name}.png`,
        fullPage: true,
      });
    });
  }

  // 2. Administrator Overview & Actions Taken
  test('Capture Admin Dashboard System User Overview', async ({ page, context }) => {
    await context.clearCookies();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.locator('#login-email').fill('alex.thompson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Alex Thompson')).toBeVisible({ timeout: 10000 });

    await banner.getByRole('button', { name: 'Dashboard' }).click();
    await expect(page.locator('[data-testid="admin-user-metrics-card"]')).toBeVisible();

    await page.screenshot({
      path: `artifacts/lab-04/screenshots/dashboards/admin-dashboard-overview.png`,
      fullPage: true,
    });
  });

  test('Capture Actions Taken Section and Record Action Modal', async ({ page, context }) => {
    await context.clearCookies();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });

    // Go to Queue and open a ticket
    await banner.getByRole('button', { name: 'Ticket Queue' }).click();
    await page.locator('table tbody tr').first().click();

    await expect(page.locator('[data-testid="actions-taken-section"]')).toBeVisible();
    await page.screenshot({
      path: `artifacts/lab-04/screenshots/actions-taken/actions-taken-section-desktop.png`,
      fullPage: true,
    });

    // Open Modal
    await page.locator('[data-testid="add-action-taken-button"]').click();
    await expect(page.locator('[data-testid="action-taken-modal"]')).toBeVisible();

    // Fill some demo text and toggle follow-up
    await page.locator('[data-testid="action-description-input"]').fill('Inspected switch trunk ports and updated VLAN configuration.');
    await page.locator('[data-testid="action-result-input"]').fill('All VLAN tags successfully provisioned and ping tests passed.');
    await page.locator('#follow-up-switch').check();
    await page.locator('[data-testid="follow-up-note-input"]').fill('Verify spanning-tree convergence after off-peak reboot.');

    await page.screenshot({
      path: `artifacts/lab-04/screenshots/actions-taken/action-taken-modal.png`,
    });
  });

  // 3. Ticket Workflow & Resolution Gate
  test('Capture Ticket Workflow and Resolution Gate', async ({ page, context }) => {
    await context.clearCookies();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // 1. Requester logs in and creates a ticket
    await page.locator('#login-email').fill('sarah.johnson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Sarah Johnson')).toBeVisible({ timeout: 10000 });

    const summary = `Workflow Screen Demo - ${Date.now()}`;
    await banner.getByRole('button', { name: 'Create Ticket' }).click();
    await page.locator('#ticketSummary').fill(summary);
    await page.locator('#ticketDescription').fill('Capturing screenshots for ticket status workflow and resolution gate.');
    await page.locator('button[type="submit"]:has-text("Submit Ticket")').click();
    await expect(page.getByText('Ticket Submitted Successfully!')).toBeVisible({ timeout: 10000 });

    await banner.getByRole('button', { name: 'My Tickets' }).click();
    await page.getByPlaceholder(/search by ticket/i).fill(summary);
    await page.locator('table tbody tr').first().click();

    // Requester clicks "Problem Appears Resolved"
    const resolveBtn = page.getByRole('button', { name: /Problem Appears Resolved/i });
    await expect(resolveBtn).toBeVisible();
    await resolveBtn.click();

    // Confirm inside modal
    await page.getByRole('button', { name: /Yes, Problem Appears Resolved/i }).click();
    await expect(page.getByText('You indicated this problem appears resolved.')).toBeVisible();

    await page.screenshot({
      path: `artifacts/lab-04/screenshots/ticket-workflow/requester-resolution-flag.png`,
      fullPage: true,
    });

    // 2. Staff logs in to inspect advisory banner and status controls
    await banner.getByRole('button', { name: 'Logout' }).click();
    await page.locator('#login-email').fill('michael.brown@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();
    await expect(banner.getByText('Michael Brown')).toBeVisible({ timeout: 10000 });

    await banner.getByRole('button', { name: 'Ticket Queue' }).click();
    await page.getByPlaceholder(/search by ticket/i).fill(summary);
    await page.locator('table tbody tr').first().click();

    await expect(page.locator('[data-testid="advisory-resolution-banner"]')).toBeVisible();

    await page.screenshot({
      path: `artifacts/lab-04/screenshots/ticket-workflow/staff-resolution-advisory-banner.png`,
      fullPage: true,
    });

    // Capture Status Controls
    const statusSelect = page.locator('#ticket-status-select');
    await expect(statusSelect).toBeVisible();
    await page.screenshot({
      path: `artifacts/lab-04/screenshots/ticket-workflow/status-workflow-controls.png`,
    });
  });
});
