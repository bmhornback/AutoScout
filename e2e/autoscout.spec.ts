import { expect, test } from '@playwright/test'

test('loads the shortlist and starts a local research workflow', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.getByRole('button', { name: 'Shortlist', exact: true }).click()
  await expect(page.getByText('Subaru Outback', { exact: false }).first()).toBeVisible()
  await page.getByRole('button', { name: /Add platform/ }).click()
  await page.getByLabel('Manufacturer').fill('Ford')
  await page.getByLabel('Model', { exact: true }).fill('Escape')
  await page.getByRole('button', { name: 'Save research' }).click()
  await expect(page.getByText('Ford Escape', { exact: false })).toBeVisible()
})
