import { test, expect } from '@playwright/test';

test.describe('E2E-03: Administrator User Management & Safety Invariants', () => {
  const testUserTimestamp = Date.now();
  const testEmail = `agent.e2e.${testUserTimestamp}@toktickit.com`;
  const initialUserName = `E2E IT Agent ${testUserTimestamp}`;
  const updatedUserName = `E2E IT Agent Updated ${testUserTimestamp}`;

  test('User Listing, Search, Role Filter, Provisioning, Edit, Password Reset, and Safety Invariants', async ({
    page,
    context,
  }) => {
    await context.clearCookies();
    await page.goto('/');

    // 1. Authenticate as Administrator (Alex Thompson)
    await page.locator('#login-email').fill('alex.thompson@toktickit.com');
    await page.locator('#login-password').fill('Password123!');
    await page.locator('button[type="submit"]').click();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Alex Thompson')).toBeVisible({ timeout: 10000 });
    await expect(banner.getByText('Admin')).toBeVisible();

    // Verify Administrator lands on User Accounts screen
    await expect(page.getByText('User Accounts')).toBeVisible();
    await expect(page.getByRole('button', { name: /\+ Create User/i })).toBeVisible();

    // 2. Test Search by Name
    const searchInput = page.getByPlaceholder(/search by name or email/i);
    await searchInput.fill('Sarah');
    await expect(page.getByRole('table').getByText('Sarah Johnson').first()).toBeVisible();
    await expect(page.getByRole('table').getByText('Michael Brown')).not.toBeVisible();

    // Clear search
    await searchInput.fill('');
    await expect(page.getByRole('table').getByText('Michael Brown').first()).toBeVisible();

    // 3. Test Role Filter
    const roleSelect = page.locator('select.zg-input:has-text("All Roles")');
    await roleSelect.selectOption('ADMINISTRATOR');
    await expect(page.getByRole('table').getByText('Alex Thompson').first()).toBeVisible();
    await expect(page.getByRole('table').getByText('Emily Davis')).not.toBeVisible();

    // Reset filter
    await roleSelect.selectOption('ALL');

    // 4. Create New User with Initial Password & Complexity Validation
    await page.getByRole('button', { name: /\+ Create User/i }).click();
    await expect(page.getByText('Create New User')).toBeVisible();

    await page.locator('#create-fullName').fill(initialUserName);
    await page.locator('#create-email').fill(testEmail);
    await page.locator('#create-role').selectOption('IT_STAFF');

    // Verify live complexity checklist updates with valid password
    await page.locator('#create-password').fill('InitialPass123!');
    await expect(page.getByText(/At least 8 characters/i)).toBeVisible();
    await expect(page.getByText(/At least 1 special character/i)).toBeVisible();

    // Submit user creation
    await page.locator('button[type="submit"]:has-text("Create User")').click();

    // Verify modal closes and new user appears in table
    await searchInput.fill(testEmail);
    await expect(page.getByRole('table').getByText(testEmail)).toBeVisible({ timeout: 5000 });

    // 5. Edit User: Update name
    const editBtn = page.getByRole('row', { name: new RegExp(testEmail, 'i') }).getByRole('button', { name: 'Edit' });
    await editBtn.click();

    await expect(page.getByText(/edit user:/i)).toBeVisible();
    await page.locator('#edit-fullName').fill(updatedUserName);
    await page.getByRole('button', { name: 'Save User Changes' }).click();

    // Verify updated full name in table
    await expect(page.getByRole('table').getByText(updatedUserName)).toBeVisible({ timeout: 5000 });

    // 6. Safety Rule BR-16: Admin cannot deactivate own account
    await searchInput.fill('Alex Thompson');
    const editSelfBtn = page.getByRole('row', { name: /alex thompson/i }).getByRole('button', { name: 'Edit' });
    await editSelfBtn.click();

    // Verify active toggle is disabled
    const activeSwitch = page.locator('#edit-isActive');
    await expect(activeSwitch).toBeDisabled();
    await expect(page.getByText(/you cannot deactivate your own account/i)).toBeVisible();

    // Close modal
    await page.locator('.modal-footer button:has-text("Close")').click();

    // 7. Reset Initial Password (BR-19)
    await searchInput.fill(testEmail);
    const editAgentBtn = page.getByRole('row', { name: new RegExp(testEmail, 'i') }).getByRole('button', { name: 'Edit' });
    await editAgentBtn.click();

    const resetPassInput = page.getByPlaceholder(/enter new initial password/i);
    await resetPassInput.fill('ResetPass456!');
    await page.getByRole('button', { name: 'Set New Initial Password' }).click();

    // Verify success banner indicating must change password on next login
    await expect(page.getByText(/initial password successfully set/i)).toBeVisible({ timeout: 5000 });
  });
});
