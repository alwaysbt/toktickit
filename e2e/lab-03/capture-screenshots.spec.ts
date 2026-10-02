import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 820, height: 1080 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Automated Screenshot Evidence Capture across Breakpoints', () => {
  test.beforeAll(async () => {
    // Ensure screenshot directories exist
    const dirs = [
      'artifacts/lab-03/screenshots/authentication',
      'artifacts/lab-03/screenshots/staff-queue',
      'artifacts/lab-03/screenshots/staff-ticket-detail',
      'artifacts/lab-03/screenshots/user-management',
    ];
    for (const d of dirs) {
      fs.mkdirSync(path.resolve(d), { recursive: true });
    }
  });

  // 1. Authentication Screens (Login & Change Password)
  for (const vp of viewports) {
    test(`Capture Login Screen - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await expect(page.locator('#login-email')).toBeVisible();
      await page.screenshot({
        path: `artifacts/lab-03/screenshots/authentication/login-${vp.name}.png`,
        fullPage: true,
      });

      if (vp.name === 'desktop') {
        // Capture invalid login error
        await page.locator('#login-email').fill('alex.thompson@toktickit.com');
        await page.locator('#login-password').fill('WrongPassword!');
        await page.locator('button[type="submit"]').click();
        await expect(page.locator('div[role="alert"]')).toBeVisible();
        await page.screenshot({
          path: `artifacts/lab-03/screenshots/authentication/login-invalid-error.png`,
          fullPage: true,
        });
      }
    });

    test(`Capture Change Password Screen - ${vp.name}`, async ({ page, context, request }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Authenticate as Admin to provision user with mustChangePassword = true
      const loginRes = await request.post('http://localhost:3000/api/auth/login', {
        data: {
          email: 'alex.thompson@toktickit.com',
          password: 'Password123!',
        },
      });
      const loginData = await loginRes.json();

      const tempEmail = `capture.pwd.${vp.name}.${Date.now()}@toktickit.com`;
      await request.post('http://localhost:3000/api/admin/users', {
        headers: { Authorization: `Bearer ${loginData.token}` },
        data: {
          fullName: `Temp User ${vp.name}`,
          email: tempEmail,
          role: 'REQUESTER',
          initialPassword: 'TempPassword123!',
          isActive: true,
        },
      });

      await page.goto('/');
      await page.locator('#login-email').fill(tempEmail);
      await page.locator('#login-password').fill('TempPassword123!');
      await page.locator('button[type="submit"]').click();

      await expect(page.getByText('Change Your Password')).toBeVisible();
      await page.screenshot({
        path: `artifacts/lab-03/screenshots/authentication/change-password-${vp.name}.png`,
        fullPage: true,
      });
    });
  }

  // 2. IT Staff Ticket Queue Screens
  for (const vp of viewports) {
    test(`Capture IT Staff Ticket Queue - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await page.locator('#login-email').fill('michael.brown@toktickit.com');
      await page.locator('#login-password').fill('Password123!');
      await page.locator('button[type="submit"]').click();

      await expect(page.getByText('IT Staff Ticket Queue')).toBeVisible();
      
      const itemLocator = vp.width >= 768
        ? page.locator('tbody tr').first()
        : page.locator('[data-testid="mobile-ticket-cards"] .card').first();
      await expect(itemLocator).toBeVisible({ timeout: 10000 });

      await page.screenshot({
        path: `artifacts/lab-03/screenshots/staff-queue/queue-${vp.name}.png`,
        fullPage: true,
      });

      if (vp.name === 'desktop') {
        // Filter by Status "In Progress"
        const statusFilter = page.locator('select.form-select').first();
        if (await statusFilter.isVisible()) {
          await statusFilter.selectOption('In Progress');
          await page.waitForTimeout(400);
          await page.screenshot({
            path: `artifacts/lab-03/screenshots/staff-queue/queue-filtered-inprogress.png`,
            fullPage: true,
          });
        }
      }
    });
  }

  // 3. IT Staff Ticket Detail Screens
  for (const vp of viewports) {
    test(`Capture IT Staff Ticket Detail - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await page.locator('#login-email').fill('michael.brown@toktickit.com');
      await page.locator('#login-password').fill('Password123!');
      await page.locator('button[type="submit"]').click();

      await expect(page.getByText('IT Staff Ticket Queue')).toBeVisible();

      // Wait for table rows or cards
      if (vp.width >= 768) {
        await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
        await page.getByRole('button', { name: 'Open' }).first().click();
      } else {
        const mobileCard = page.locator('[data-testid="mobile-ticket-cards"] .card').first();
        await expect(mobileCard).toBeVisible({ timeout: 10000 });
        await mobileCard.click();
      }

      await expect(page.getByText('IT Helpdesk Ticket')).toBeVisible({ timeout: 10000 });
      await page.screenshot({
        path: `artifacts/lab-03/screenshots/staff-ticket-detail/ticket-detail-${vp.name}.png`,
        fullPage: true,
      });

      if (vp.name === 'desktop') {
        // Capture Internal Notes tab
        const notesTab = page.getByRole('button', { name: /internal notes/i });
        await notesTab.click();
        await page.waitForTimeout(300);
        await page.screenshot({
          path: `artifacts/lab-03/screenshots/staff-ticket-detail/ticket-detail-internal-notes.png`,
          fullPage: true,
        });

        // Capture Public Comments tab
        const commentsTab = page.getByRole('button', { name: /public comments/i });
        await commentsTab.click();
        await page.waitForTimeout(300);
        await page.screenshot({
          path: `artifacts/lab-03/screenshots/staff-ticket-detail/ticket-detail-public-comments.png`,
          fullPage: true,
        });
      }
    });
  }

  // 4. Administrator User Management Screens
  for (const vp of viewports) {
    test(`Capture User Management - ${vp.name}`, async ({ page, context }) => {
      await context.clearCookies();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await page.locator('#login-email').fill('alex.thompson@toktickit.com');
      await page.locator('#login-password').fill('Password123!');
      await page.locator('button[type="submit"]').click();

      await expect(page.getByRole('heading', { name: /user accounts/i })).toBeVisible({ timeout: 10000 });
      await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

      await page.screenshot({
        path: `artifacts/lab-03/screenshots/user-management/user-admin-${vp.name}.png`,
        fullPage: true,
      });

      if (vp.name === 'desktop') {
        // Capture Create User Modal
        await page.getByRole('button', { name: /\+ Create User/i }).click();
        await expect(page.getByText('Create New User')).toBeVisible();
        await page.locator('#create-password').fill('TestPass123!');
        await page.screenshot({
          path: `artifacts/lab-03/screenshots/user-management/create-user-modal.png`,
        });
        await page.locator('.modal-footer button:has-text("Cancel")').click();

        // Capture Edit User Modal with Self-Deactivation Safety Guard
        const searchInput = page.getByPlaceholder(/search by name or email/i);
        await searchInput.fill('Alex Thompson');
        const editSelfBtn = page.getByRole('row', { name: /alex thompson/i }).getByRole('button', { name: 'Edit' });
        await editSelfBtn.click();
        await expect(page.getByText(/you cannot deactivate your own account/i)).toBeVisible();
        await page.screenshot({
          path: `artifacts/lab-03/screenshots/user-management/edit-user-safety-guard.png`,
        });
        await page.locator('.modal-footer button:has-text("Close")').click();
      }
    });
  }
});
