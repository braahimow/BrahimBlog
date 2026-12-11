import { Router } from "express"
import { getAdminPostById, getAdminPosts, setPostPublished } from "../controllers/post.controller.js"
import {
  acceptTeamInvitation,
  createTeamInvitation,
  getPermissionAuditLog,
  getTeamConfig,
  getTeamInvitations,
  getTeamMember,
  getTeamMembers,
  removeTeamMember,
  revokeTeamInvitation,
  updateFirebaseCustomClaims,
  updateTeamMemberProfile,
  updateTeamRolePolicy,
  updateTeamMemberPermissions,
  updateTeamMemberRole,
  updateTeamMemberStatus,
} from "../controllers/team.controller.js"
import {
  createAdminCourse,
  deleteAdminCourse,
  getAdminCourses,
  getAdminCourseEnrollments,
  importAdminCourses,
  updateAdminCourse,
  updateAdminEnrollmentStatus,
} from "../controllers/course.controller.js"
import { protectRoute } from "../middlewares/protectRoute.js"
import {
  requireCourseUpdatePermission,
  requireOwner,
  requirePermission,
} from "../middlewares/requirePermission.js"

const router = Router()

router.use(protectRoute)
router.get("/team/config", requireOwner, getTeamConfig)
router.put("/team/roles/:role", requireOwner, updateTeamRolePolicy)
router.get("/team/audit", requireOwner, getPermissionAuditLog)
router.get("/team/invitations", requireOwner, getTeamInvitations)
router.post("/team/invitations", requireOwner, createTeamInvitation)
router.post("/team/invitations/accept", acceptTeamInvitation)
router.delete("/team/invitations/:invitationId", requireOwner, revokeTeamInvitation)
router.get("/users", requirePermission("users", "read"), getTeamMembers)
router.get("/users/:userId", requirePermission("users", "read"), getTeamMember)
router.patch("/users/:userId/profile", requireOwner, updateTeamMemberProfile)
router.patch("/users/:userId/role", requireOwner, updateTeamMemberRole)
router.put("/users/:userId/permissions", requireOwner, updateTeamMemberPermissions)
router.put("/users/:userId/firebase-claims", requireOwner, updateFirebaseCustomClaims)
router.patch("/users/:userId/status", requireOwner, updateTeamMemberStatus)
router.delete("/users/:userId", requireOwner, removeTeamMember)
router.get("/posts", requirePermission("blogs", "read"), getAdminPosts)
router.get("/posts/:postId", requirePermission("blogs", "read"), getAdminPostById)
router.patch("/posts/:postId/status", requirePermission("blogs", "publish"), setPostPublished)
router.get("/courses", requirePermission("courses", "read"), getAdminCourses)
router.post("/courses", requirePermission("courses", "create"), createAdminCourse)
router.post("/courses/import", requirePermission("courses", "create"), importAdminCourses)
router.patch("/courses/:courseId", requireCourseUpdatePermission, updateAdminCourse)
router.delete("/courses/:courseId", requirePermission("courses", "delete"), deleteAdminCourse)
router.get("/course-enrollments", requirePermission("payments", "read"), getAdminCourseEnrollments)
router.patch("/course-enrollments/:enrollmentId/status", requirePermission("payments", "manage"), updateAdminEnrollmentStatus)

export default router