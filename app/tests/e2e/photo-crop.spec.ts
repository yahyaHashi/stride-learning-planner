import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('stride-preview-v1', JSON.stringify({ profile: { display_name: 'Crop Test', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 }, courses: [], sessions: [], rests: [] })));
  await page.goto('/preview/account/edit');
});

async function chooseTestPhoto(page: Page) {
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 300;
    const context = canvas.getContext('2d')!;
    for (const [index, color] of ['#ff0000', '#00ff00', '#0000ff'].entries()) { context.fillStyle = color; context.fillRect(index * 200, 0, 200, 300); }
    return canvas.toDataURL('image/png').split(',')[1];
  });
  // Isolated preview harness: drive the same file input; all saves below are mocked.
  await page.getByLabel('Choose profile photo').setInputFiles({ name: 'test-photo.png', mimeType: 'image/png', buffer: Buffer.from(encoded, 'base64') });
  await expect(page.getByRole('dialog', { name: 'Adjust your photo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save photo', exact: true })).toBeEnabled();
}

test('cancel and invalid photos never upload or alter profile edits', async ({ page }) => {
  let uploads = 0;
  await page.route('**/api/profile/photo', async route => { if (route.request().method() === 'POST') uploads++; await route.fulfill({ json: { saved: true } }); });
  await page.getByLabel('Display name', { exact: true }).fill('Unsaved name');
  await chooseTestPhoto(page);
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByLabel('Display name', { exact: true })).toHaveValue('Unsaved name');
  await chooseTestPhoto(page);
  await expect(page.getByRole('slider', { name: /Zoom/ })).toHaveValue('1');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByLabel('Choose profile photo').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
  await expect(page.getByRole('alert')).toContainText('could not be opened');
  await expect(page.getByRole('button', { name: 'Save photo', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(uploads).toBe(0);
});

test('pan and zoom export the chosen pixels, preserve the crop on failure, and retry', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const uploads: Buffer[] = [];
  await page.route('**/api/profile/photo', async route => {
    if (route.request().method() !== 'POST') { await route.fulfill({ status: 404 }); return; }
    const body = await new Response(new Uint8Array(route.request().postDataBuffer()!), { headers: { 'Content-Type': route.request().headers()['content-type'] } }).formData();
    const file = body.get('photo') as File;
    expect(file.type).toBe('image/png'); uploads.push(Buffer.from(await file.arrayBuffer()));
    await route.fulfill({ status: uploads.length === 1 ? 503 : 200, json: uploads.length === 1 ? { error: 'Your photo could not be saved. Please try again.' } : { saved: true } });
  });
  await chooseTestPhoto(page);
  expect(uploads).toHaveLength(0);
  const slider = page.getByRole('slider', { name: /Zoom/ });
  await slider.focus(); await page.keyboard.press('End');
  await expect(slider).toHaveValue('3');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(slider).toHaveValue('1');
  for (let n = 0; n < 10; n++) await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(slider).toHaveAttribute('aria-valuetext', '200%');
  const stage = page.getByRole('group', { name: 'Photo position' });
  const box = (await stage.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (info.project.name === 'mobile') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x - box.width * 0.8, y: start.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(start.x, start.y); await page.mouse.down(); await page.mouse.move(start.x - box.width * 0.8, start.y, { steps: 6 }); await page.mouse.up();
  }
  await page.screenshot({ path: `/tmp/stride-photo-crop-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Please try again');
  await expect(slider).toHaveAttribute('aria-valuetext', '200%');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Photo saved.' })).toHaveText('Photo saved.');
  expect(uploads).toHaveLength(2);
  expect(uploads[0].equals(uploads[1])).toBe(true);
  expect(uploads[1].readUInt32BE(16)).toBe(150);
  expect(uploads[1].readUInt32BE(20)).toBe(150);
  const pixel = await page.evaluate(async encoded => {
    const image = new Image(); image.src = `data:image/png;base64,${encoded}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 150;
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0);
    return [...context.getImageData(75, 75, 1, 1).data];
  }, uploads[1].toString('base64'));
  expect(pixel).toEqual([0, 0, 255, 255]); // The moved frame selects blue; the original center was green.
  expect(errors).toEqual([]);
});
