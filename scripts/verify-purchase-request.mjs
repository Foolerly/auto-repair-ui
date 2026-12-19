import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// 模拟分页接口，验证列表直接使用关联结果，新增申请只提交结构化字段和原因。
const server = await preview({ preview: { host: '127.0.0.1', port: 18946, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  await page.addInitScript(() => {
    localStorage.setItem('token', 'demo')
    localStorage.setItem('userInfo', JSON.stringify({ roles: ['ROLE_ADMIN'] }))
  })
  let allRequests = 0
  let submitted
  await page.route('**/api/**', route => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    let data = []
    if (path === '/api/part/all') {
      allRequests++
      data = [{ id: 1, partName: '机滤', spec: 'A1' }]
    }
    if (path === '/api/purchase-request') {
      if (req.method() === 'POST') submitted = req.postDataJSON()
      data = { total: 1, records: [{ id: 1, requestNo: 'PR001', partId: 1, partName: '机滤', spec: 'A1', qty: 3, unit: '件', status: 0 }] }
    }
    return route.fulfill({ json: { code: 200, data } })
  })
  await page.goto('http://127.0.0.1:18946/purchase-request')
  await page.getByText('PR001').first().waitFor()
  assert.equal(allRequests, 0)
  const table = await page.locator('.el-table').first().innerText()
  for (const text of ['机滤', 'A1', '3', '件']) assert.ok(table.includes(text), text)
  assert.ok(!table.includes('采购明细'))
  await page.getByText('新增申请').click()
  await page.locator('.el-dialog .el-select__wrapper').click()
  await page.getByRole('option', { name: /机滤/ }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await page.getByText('新增成功').waitFor()
  assert.deepEqual(submitted, { partId: 1, qty: 1, reason: '' })
  console.log('采购申请列表与新增验证通过')
} finally {
  await browser?.close()
  await server.close()
}
