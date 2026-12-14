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
import {
  createAdminService,
  deleteAdminService,
  getAdminServices,
  importAdminServices,
  updateAdminService,
} from "../controllers/service.controller.js"
import { protectRoute } from "../middlewares/protectRoute.js"
import {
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
router.get("/courses", requireOwner, getAdminCourses)
router.post("/courses", requireOwner, createAdminCourse)
router.post("/courses/import", requireOwner, importAdminCourses)
router.patch("/courses/:courseId", requireOwner, updateAdminCourse)
router.delete("/courses/:courseId", requireOwner, deleteAdminCourse)
router.get("/course-enrollments", requireOwner, getAdminCourseEnrollments)
router.patch("/course-enrollments/:enrollmentId/status", requireOwner, updateAdminEnrollmentStatus)
router.get("/services", requireOwner, getAdminServices)
router.post("/services", requireOwner, createAdminService)
router.post("/services/import", requireOwner, importAdminServices)
router.patch("/services/:serviceId", requireOwner, updateAdminService)
router.delete("/services/:serviceId", requireOwner, deleteAdminService)

export default router