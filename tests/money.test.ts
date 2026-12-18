import { expect, it } from 'vitest'
import { money, settlementAmount } from '../src/views/h5/money'

it('优先使用有效工单金额，缺失或非正数时使用报价', () => {
  expect(settlementAmount('100', 90)).toBe(100)
  expect(settlementAmount('0.00', '90.20')).toBe(90.2)
  expect(settlementAmount(null, 90)).toBe(90)
  expect(settlementAmount(-1, 0)).toBeNull()
})

it('区分零金额和缺失金额，保留两位小数', () => {
  expect(money(0)).toBe('¥0.00')
  expect(money('12.5')).toBe('¥12.50')
  expect(money(null)).toBe('—')
})
