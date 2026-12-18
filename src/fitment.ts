export interface Model {
  id: number
  brand: string
  series: string
  modelYear?: string
  displacement?: string
}
interface Car { brand?: string; model?: string; plateNumber?: string }
interface Part { vehicleModelIds?: number[] }

export const modelLabel = (m: Model) =>
  [m.brand, m.series, m.modelYear, m.displacement].filter(Boolean).join(' ')

export const carLabel = (car?: Car) =>
  [car?.plateNumber, car?.brand, car?.model].filter(Boolean).join(' ')

const normalize = (text?: string) => (text || '').normalize('NFKC').toLowerCase().replace(/\s/g, '')

// 档案只有品牌和车型文本，不按子串猜年款或排量。
export function matchCar(car: Car | undefined, models: Model[]) {
  if (!normalize(car?.brand) || !normalize(car?.model)) return null
  const matches = models.filter(m => {
    if (normalize(m.brand) !== normalize(car?.brand) || !normalize(m.series)) return false
    const names = [m.series, [m.series,m.modelYear].join(''), [m.series,m.displacement].join(''),
      [m.series,m.modelYear,m.displacement].join('')]
    return names.some(name => normalize(name) === normalize(car?.model) ||
      normalize(m.brand + name) === normalize(car?.model))
  })
  return matches.length === 1 ? matches[0]!.id : null
}

export function fitLabel(part: Part | undefined, id?: number | null) {
  if (!id) return '未选车型'
  if (!part?.vehicleModelIds?.length) return '适配待确认'
  return part.vehicleModelIds.includes(id) ? '适配' : '未列入适配'
}

export function fitNames(part: Part, models: Model[]) {
  const labels = models.filter(m => part.vehicleModelIds?.includes(m.id)).map(modelLabel)
  return labels.join('、') || '适配待确认'
}

export function fitFirst<T extends Part>(parts: T[], id?: number | null) {
  return [...parts].sort((a,b) => Number(fitLabel(b,id) === '适配') - Number(fitLabel(a,id) === '适配'))
}
