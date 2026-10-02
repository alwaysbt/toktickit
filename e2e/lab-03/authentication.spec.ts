import { test, expect } from '@playwright/test';

test.describe('E2E-01: Authentication, Session & First-Login Password Change', () => {
  test.beforeEach(async ({ page, context }) => {
    // Clear cookies and storage for clean session state
    await context.clearCookies();
    await page.goto('/');
  });

  test('TC-AUTH-01: Valid login displays authenticated shell with user name and role badge', async ({ page }) => {
    // Expect login page
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();

    // Fill valid Administrator credentials
    await page.locator('#login-email').fill('alex.thompson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    // Verify authenticated shell renders with user information in header banner
    const banner = page.getByRole('banner');
    await expect(banner.getByText('Alex Thompson')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('Admin')).toBeVisible();
    await expect(banner.getByRole('button', { name: 'Logout' })).toBeVisible();
  });

  test('TC-AUTH-02: Invalid credentials display safe error message without leaking sensitive details', async ({ page }) => {
    await page.locator('#login-email').fill('alex.thompson@toktickit.com');
    await page.locator('#login-password').fill('WrongPassword999!');
    await page.locator('button[type="submit"]').click();

    // Verify safe generic error alert
    const alert = page.locator('div[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/invalid email or password/i);
  });

  test('TC-AUTH-03: Inactive account login fails safely with generic error', async ({ page }) => {
    // kevin.patel is seeded as inactive (isActive = false)
    await page.locator('#login-email').fill('kevin.patel@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const alert = page.locator('div[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/invalid email or password/i);
  });

  test('TC-AUTH-04: User logout clears session and returns to login barrier', async ({ page }) => {
    // Login as IT Staff
    await page.locator('#login-email').fill('sarah.johnson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Sarah Johnson')).toBeVisible({ timeout: 10000 });

    // Perform Logout
    await banner.getByRole('button', { name: 'Logout' }).click();

    // Verify returned to Login screen
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();

    // Reload page to verify unauthenticated persistence
    await page.reload();
    await expect(page.locator('#login-email')).toBeVisible();
  });

  test('TC-AUTH-05: Mandatory password change blocks access to normal screens until updated', async ({ page, request }) => {
    // 1. Authenticate as Admin to provision user
    const loginRes = await request.post('http://localhost:3000/api/auth/login', {
      data: {
        email: 'alex.thompson@toktickit.com',
        password: 'Password123!',
      },
    });
    expect(loginRes.ok()).toBeTruthy();
    const loginBody = await loginRes.json();
    const adminToken = loginBody.token;

    const testEmail = `temp.user.${Date.now()}@toktickit.com`;
    const initialPassword = 'TempPassword123!';

    const createRes = await request.post('http://localhost:3000/api/admin/users', {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
      data: {
        fullName: 'Ephemeral User',
        email: testEmail,
        role: 'REQUESTER',
        initialPassword: initialPassword,
        isActive: true,
      },
    });
    expect(createRes.status()).toBe(201);

    // 2. Log in with the newly created temporary user
    await page.goto('/');
    await page.locator('#login-email').fill(testEmail);
    await page.locator('#login-password').fill(initialPassword);
    await page.locator('button[type="submit"]').click();

    // 3. User must be redirected immediately to Change Password barrier
    await expect(page.getByText('Change Your Password')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#current-password')).toBeVisible();
    await expect(page.locator('#new-password')).toBeVisible();
    await expect(page.locator('#confirm-password')).toBeVisible();

    // 4. Fill in new password satisfying complexity
    const newPassword = 'SecureNewPassword456!';
    await page.locator('#current-password').fill(initialPassword);
    await page.locator('#new-password').fill(newPassword);
    await page.locator('#confirm-password').fill(newPassword);

    // 5. Submit new password
    await page.getByRole('button', { name: 'Update Password & Continue' }).click();

    // 6. Verify entry into main application shell
    const banner = page.getByRole('banner');
    await expect(banner.getByText('Ephemeral User')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('Requester')).toBeVisible();
  });
});
