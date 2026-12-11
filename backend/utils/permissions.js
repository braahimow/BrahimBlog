export const ROLES = ["owner", "editor", "viewer"]

export const PERMISSION_CATALOG = {
  users: ["read", "manage"],
  roles: ["read", "manage"],
  blogs: ["read", "create", "update", "delete", "publish"],
  courses: ["read", "create", "update", "delete", "publish"],
  media: ["read", "create", "update", "delete", "manage"],
  analytics: ["read"],
  reports: ["read"],
  settings: ["read", "update", "manage"],
  payments: ["read", "manage"],
  integrations: ["read", "manage"],
  security: ["read", "manage"],
  ownership: ["manage"],
}

const OWNER_ONLY_RESOURCES = new Set([
  "roles",
  "security",
  "ownership",
])
const OWNER_ONLY_PERMISSIONS = new Set(["users:manage"])

const ROLE_DEFAULTS = {
  editor: {
    blogs: ["read", "create", "update"],
    courses: ["read", "create", "update"],
    media: ["read", "create", "update"],
  },
  viewer: {
    users: ["read"],
    blogs: ["read"],
    courses: ["read"],
    media: ["read"],
  },
}

export const normalizeRole = (role) => {
  if (role === "admin") return "editor"
  if (role === "user" || !ROLES.includes(role)) return "viewer"
  return role
}

export const isValidPermission = (resource, action) =>
  Object.hasOwn(PERMISSION_CATALOG, resource)
  && PERMISSION_CATALOG[resource].includes(action)

export const canPermission = (user, resource, action) => {
  const role = normalizeRole(user?.role)
  if (!isValidPermission(resource, action)) return false
  if (role === "owner") return true
  if (OWNER_ONLY_RESOURCES.has(resource) || OWNER_ONLY_PERMISSIONS.has(`${resource}:${action}`)) return false
  if (role === "viewer" && action !== "read") return false

  const override = user?.permissionOverrides?.find((item) =>
    item.resource === resource && item.action === action,
  )
  if (override) return override.allowed === true

  const roleOverride = user?.rolePermissionOverrides?.find((item) =>
    item.resource === resource && item.action === action,
  )
  if (roleOverride) return roleOverride.allowed === true

  return ROLE_DEFAULTS[role]?.[resource]?.includes(action) || false
}

export const validatePermissionOverrides = (roleInput, permissions) => {
  const role = normalizeRole(roleInput)
  if (!Array.isArray(permissions) || permissions.length > 100) {
    return { error: "permissions must be an array with at most 100 entries" }
  }

  const seen = new Set()
  for (const permission of permissions) {
    if (!permission || typeof permission !== "object" || Array.isArray(permission)
      || !isValidPermission(permission.resource, permission.action)
      || typeof permission.allowed !== "boolean") {
      return { error: "Each permission requires a valid resource, action, and boolean allowed value" }
    }

    const key = `${permission.resource}:${permission.action}`
    if (seen.has(key)) return { error: `Duplicate permission: ${key}` }
    seen.add(key)

    if (role !== "owner"
      && (OWNER_ONLY_RESOURCES.has(permission.resource)
        || OWNER_ONLY_PERMISSIONS.has(`${permission.resource}:${permission.action}`))
      && permission.allowed) {
      return { error: `${permission.resource}.${permission.action} is reserved for Owners` }
    }
    if (role === "viewer" && permission.action !== "read" && permission.allowed) {
      return { error: "Viewer roles can only receive read permissions" }
    }
  }

  return { value: permissions }
}

export const getEffectivePermissions = (user) => {
  const permissions = []
  for (const [resource, actions] of Object.entries(PERMISSION_CATALOG)) {
    for (const action of actions) {
      if (canPermission(user, resource, action)) permissions.push({ resource, action })
    }
  }
  return permissions
}
