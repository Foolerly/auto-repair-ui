import { describe, it, expect } from 'vitest'
import { matchCar, fitFirst, fitNames, fitLabel } from '../src/fitment'

const models = [
  { id: 1, brand: '大众', series: '朗逸', modelYear: '2022款', displacement: '1.5L' },
  { id: 2, brand: '大众', series: '朗逸', modelYear: '2023款', displacement: '1.5L' },
  { id: 3, brand: '丰田', series: '凯美瑞' },
]
describe('车型适配', () => {
  it('同车系多个年款时不猜测', () => {
    expect(matchCar({ brand: '大众', model: '朗逸' }, models)).toBeNull()
    expect(matchCar({ brand: '大众', model: '朗逸 2023款 1.5l' }, models)).toBe(2)
  })
  it('唯一匹配且不接受部分名称或错误品牌', () => {
    expect(matchCar({ brand: '丰田', model: '丰田 凯美瑞' }, models)).toBe(3)
    expect(matchCar({ brand: '丰田', model: '凯美' }, models)).toBeNull()
    expect(matchCar({ brand: '大众', model: '凯美瑞' }, models)).toBeNull()
  })
  it('无关联不视作通用，同一配件可匹配多个车型', () => {
    expect(fitLabel({}, 1)).toBe('适配待确认')
    expect(fitLabel({vehicleModelIds:[1,2]}, 2)).toBe('适配')
    expect(fitLabel({vehicleModelIds:[1]}, 2)).toBe('未列入适配')
    expect(fitNames({vehicleModelIds:[1,3]}, models)).toContain('1.5L、丰田')
  })
  it('优先显示适配件，保留原顺序和工单范围', () => {
    const parts = [{vehicleModelIds:[]}, {vehicleModelIds:[1]}]
    expect(fitFirst(parts, 1)).toEqual([parts[1],parts[0]])
    expect(parts[0]!.vehicleModelIds).toEqual([])
  })
})
