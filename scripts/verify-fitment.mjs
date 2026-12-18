import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// 使用构建产物和模拟接口，不读写真实工单、车辆或库存。
const server = await preview({ preview: { host: '127.0.0.1', port: 18945, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({viewport:{width:320,height:760}})
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    sessionStorage.setItem('customer', JSON.stringify({customerId:1}))
    localStorage.setItem('token','demo')
    localStorage.setItem('userInfo',JSON.stringify({roles:['ROLE_ADMIN']}))
  })
  const models = [{id:1,brand:'丰田',series:'凯美瑞'}, {id:2,brand:'大众',series:'朗逸'}]
  const cars = models.map(m => ({id:m.id,brand:m.brand,model:m.series,plateNumber:'车牌'+m.id,customerId:1}))
  const parts = ['火花塞','刹车片','机油'].map((partName,i) => ({
    id:i+1,partName,stockQty:12,price:50,vehicleModelIds:[[2],[1],[]][i],
  }))
  const orders = cars.map(car => ({id:car.id,orderNo:'WX00'+car.id,vehicleId:car.id,customerId:1,
    vehicleSummary:car,workOrderStatus:4,faultDescription:'检修',parts:[{partId:1},{partId:2}]}))
  let query
  await page.route('**/api/**', r => {
    const url = new URL(r.request().url())
    const path = url.pathname
    let data = []
    if (['/api/client/vehicle-models','/api/vehicle-model/all'].includes(path)) data = models
    if (['/api/vehicle/customer/1','/api/vehicle/all'].includes(path)) data = cars
    if (['/api/client/parts','/api/part/with-models'].includes(path)) data = parts
    if (path === '/api/part') {
      query = url.searchParams
      const records = parts.filter(p => !query.get('modelId') || p.vehicleModelIds.includes(Number(query.get('modelId'))))
      data = {records,total:records.length}
    }
    if (path === '/api/work-order') data = {records:orders,total:2}
    if (path === '/api/requisition') data = {records:[],total:0}
    if (path === '/api/work-order/1') data = orders[0]
    if (path === '/api/work-order/2') data = orders[1]
    return r.fulfill({json:{code:200,data}})
  })
  const go = path => page.goto('http://127.0.0.1:18945'+path)
  async function choose(label, option) {
    await page.locator('.el-select').filter({has:page.getByText(label,{exact:true})}).first().locator('.el-select__wrapper').click()
    await page.getByRole('option',{name:option}).click()
  }
  await go('/h5/mall')
  await choose('选择我的车辆','车牌1')
  await page.getByText('仅看适配').click()
  assert.deepEqual(await page.locator('.product strong').allTextContents(),['刹车片'])
  await choose('车牌1 丰田 凯美瑞','车牌2')
  await page.getByText('仅看适配').click()
  assert.deepEqual(await page.locator('.product strong').allTextContents(),['火花塞'])
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
  console.log('mall OK')
  await page.setViewportSize({width:1440,height:900})
  await go('/part')
  await page.locator('.part-link').first().waitFor()
  await choose('全部车型','丰田')
  await page.locator('.part-link').nth(1).waitFor({state:'detached'})
  assert.equal(query.get('modelId'),'1')
  assert.equal(query.get('page'),'1')
  assert.equal((await page.locator('.part-link').innerText()).trim(),'刹车片')
  console.log('parts OK')
  await go('/work-order')
  await page.getByRole('button',{name:'维修记录'}).first().click()
  await page.locator('.el-dialog').getByText('未列入适配',{exact:true}).waitFor()
  console.log('work order OK')
  await go('/requisition')
  await page.getByText('新增领料单').click()
  await choose('选择维修中的工单','WX001')
  await page.getByText('车牌1 丰田 凯美瑞 · 丰田 凯美瑞').waitFor()
  await choose('选择配件','火花塞')
  await page.getByRole('button',{name:'添加',exact:true}).click()
  await page.getByText('返回检查').click()
  await choose('WX001 · 检修','WX002')
  await page.getByText('车牌2 大众 朗逸 · 大众 朗逸').waitFor()
  await choose('选择配件','火花塞 · 适配')
  await page.getByRole('button',{name:'添加',exact:true}).click()
  await page.locator('.el-dialog .el-table__body').getByText('火花塞').waitFor()
  assert.deepEqual(errors,[])
  console.log('requisition OK')
} finally {
  await browser?.close()
  await server.close()
}
