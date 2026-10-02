import { test, expect } from '@playwright/test';

test('Capture Requester Resolution Callout Banner for Answer Part 7', async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  const uniqueSummary = `Resolution Banner Evidence - ${Date.now()}`;

  // 1. Login as Requester
  await page.locator('#login-email').fill('emily.davis@toktickit.com');
  await page.locator('#login-password').fill('Password123!');
  await page.locator('button[type="submit"]').click();

  const reqBanner = page.getByRole('banner');
  await expect(reqBanner.getByText('Emily Davis')).toBeVisible({ timeout: 10000 });

  // 2. Create ticket
  await reqBanner.getByRole('button', { name: 'Create Ticket' }).click();
  await page.locator('#ticketSummary').fill(uniqueSummary);
  await page.locator('#ticketDescription').fill('Network issue for testing resolution callout.');
  await page.locator('button[type="submit"]:has-text("Submit Ticket")').click();
  await expect(page.getByText('Ticket Submitted Successfully!')).toBeVisible({ timeout: 10000 });

  // Go to My Tickets and indicate resolved
  await page.getByRole('button', { name: /go to my tickets/i }).click();
  await page.getByText(uniqueSummary).first().click();
  await expect(page.getByText('Support Ticket')).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'Problem Appears Resolved' }).click();
  await page.getByRole('button', { name: 'Yes, Problem Appears Resolved' }).click();
  await expect(page.getByText(/you indicated this problem appears resolved/i)).toBeVisible({ timeout: 5000 });

  // Logout
  await reqBanner.getByRole('button', { name: 'Logout' }).click();
  await expect(page.locator('#login-email')).toBeVisible();

  // 3. Login as IT Staff (Alex Rivera)
  await page.locator('#login-email').fill('alex.rivera@toktickit.com');
  await page.locator('#login-password').fill('Password123!');
  await page.locator('button[type="submit"]').click();

  const staffBanner = page.getByRole('banner');
  await expect(staffBanner.getByText('Alex Rivera')).toBeVisible({ timeout: 10000 });
  await staffBanner.getByRole('button', { name: 'My Queue' }).click();

  // Find ticket and open it
  const searchInput = page.getByPlaceholder(/search by ticket/i);
  await searchInput.fill(uniqueSummary);
  await page.getByText(uniqueSummary).first().click();

  // Verify the Callout banner appears
  await expect(page.getByText('Requester indicated this issue appears resolved.')).toBeVisible({ timeout: 10000 });

  // Capture screenshot of the full detail screen highlighting the callout banner
  await page.screenshot({
    path: 'artifacts/lab-03/screenshots/staff-ticket-detail/ticket-detail-resolved-callout.png',
    fullPage: true,
  });
});
