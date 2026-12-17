import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const baseUrl = process.env.OFFLINE_PREVIEW_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({
  executablePath: edgePath,
  headless: true,
});

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const apiRequests = [];
  const pageErrors = [];

  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) {
      apiRequests.push(request.url());
    }
  });
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto(`${baseUrl}/#/h5/login`, { waitUntil: 'networkidle' });
  await page.getByText('离线演示模式').waitFor();

  const inputs = page.locator('input');
  assert.equal(await inputs.nth(0).inputValue(), '13900000001');
  assert.equal(await inputs.nth(1).inputValue(), '123456');

  await page.locator('.login-submit').click();
  await page.waitForURL('**/#/h5/home');
  await page.getByText('进行中的工单').waitFor();
  await page.getByText('WX20261128001').waitFor();
  await page.screenshot({
    path: 'outputs/offline-home.png',
    fullPage: true,
  });

  await page.locator('.home-action').filter({ hasText: '维修记录' }).click();
  await page.waitForURL('**/#/h5/history');
  await page.getByText('WX20261128002').waitFor();

  assert.deepEqual(apiRequests, [], `离线页面不应请求后端: ${apiRequests.join(', ')}`);
  assert.deepEqual(pageErrors, [], `页面不应出现运行错误: ${pageErrors.join(', ')}`);

  console.log(
    JSON.stringify({
      login: true,
      homeOrders: true,
      historyOrders: true,
      backendRequests: apiRequests.length,
      pageErrors: pageErrors.length,
    }),
  );
} finally {
  await browser.close();
}
