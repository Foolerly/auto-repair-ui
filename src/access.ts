export function canAccess(roles: string[], permissions: string[], code?: string) {
  if (!code || roles.includes('ROLE_ADMIN')) return true
  if (roles.includes('ROLE_BOSS')) return code === 'report:manage' && permissions.includes(code)
  if (code === 'workorder:issue') return roles.includes('ROLE_TECHNICIAN') && permissions.includes('workorder:manage')
  if (code === 'part:category' || code === 'model:manage') return false
  return permissions.includes(code)
}
