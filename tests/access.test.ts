import { expect, it } from 'vitest'
import { canAccess } from '../src/access'

it('老板即便缓存旧业务权限也只有经营看板', () => {
  const old = ['purchase:manage','payment:manage','workorder:manage','report:manage','system:user']
  for (const code of old) expect(canAccess(['ROLE_BOSS'],old,code)).toBe(code === 'report:manage')
  expect(canAccess(['ROLE_BOSS','ROLE_ADMIN'],old,'system:user')).toBe(true)
})
it('有工单权限的前台不能领料，技师可以', () => {
  const perms = ['workorder:manage']
  expect(canAccess(['ROLE_RECEPTION'],perms,'workorder:issue')).toBe(false)
  expect(canAccess(['ROLE_TECHNICIAN'],perms,'workorder:issue')).toBe(true)
  expect(canAccess(['ROLE_TECHNICIAN'],[],'workorder:issue')).toBe(false)
})
it('配件和车型基础资料维护与读取分开', () => {
  for (const role of ['ROLE_PURCHASER','ROLE_TECHNICIAN','ROLE_RECEPTION']) {
    const perms = ['part:info','part:category']
    expect(canAccess([role],perms,'part:info')).toBe(true)
    expect(canAccess([role],perms,'part:category')).toBe(false)
    expect(canAccess([role],perms,'model:manage')).toBe(false)
  }
  expect(canAccess(['ROLE_ADMIN'],[],'model:manage')).toBe(true)
})
