import { canPermission } from "../utils/permissions.js"

export const requirePermission = (resource, action) => (req, res, next) => {
  if (!canPermission(req.user, resource, action)) {
    return res.status(403).json({ error: `You do not have permission to ${action} ${resource}` })
  }

  return next()
}

export const requireOwner = requirePermission("roles", "manage")
