import { canPermission } from "../utils/permissions.js"

export const requirePermission = (resource, action) => (req, res, next) => {
  if (!canPermission(req.user, resource, action)) {
    return res.status(403).json({ error: `You do not have permission to ${action} ${resource}` })
  }

  return next()
}

export const requireOwner = requirePermission("roles", "manage")

export const requireCourseUpdatePermission = (req, res, next) => {
  if (!canPermission(req.user, "courses", "update")) {
    return res.status(403).json({ error: "You do not have permission to update courses" })
  }
  if (Object.hasOwn(req.body || {}, "isPublished") && !canPermission(req.user, "courses", "publish")) {
    return res.status(403).json({ error: "Publishing permission is required to change course visibility" })
  }

  return next()
}
