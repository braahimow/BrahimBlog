const roleDefaults = {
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
  if (role === "user" || !["owner", "editor", "viewer"].includes(role)) return "viewer"
  return role
}

export const hasPermission = (user, resource, action) => {
  const role = normalizeRole(user?.role)
  if (role === "owner") return true
  if (["roles", "settings", "payments", "integrations", "security", "ownership"].includes(resource)) return false
  if (resource === "users" && action === "manage") return false
  if (role === "viewer" && action !== "read") return false

  const explicitPermission = user?.permissions?.find?.((permission) =>
    permission.resource === resource && permission.action === action,
  )
  if (explicitPermission) return true

  const override = user?.permissionOverrides?.find?.((permission) =>
    permission.resource === resource && permission.action === action,
  )
  if (override) return override.allowed === true

  return roleDefaults[role]?.[resource]?.includes(action) || false
}

export const canOpenAdmin = (user) =>
  hasPermission(user, "users", "read")
  || hasPermission(user, "blogs", "read")
  || hasPermission(user, "courses", "read")

export const permissionActions = {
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

export const isPermissionDefault = (roleInput, resource, action) => {
  const role = normalizeRole(roleInput)
  if (role === "owner") return true
  if (["roles", "settings", "payments", "integrations", "security", "ownership"].includes(resource)) return false
  if (resource === "users" && action === "manage") return false
  if (role === "viewer" && action !== "read") return false
  return roleDefaults[role]?.[resource]?.includes(action) || false
}
