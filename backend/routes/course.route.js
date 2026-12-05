import { Router } from "express"
import {
  enrollInCourse,
  getCourseBySlug,
  getCourseEnrollments,
  getCourseLearningContent,
  getCourseCertificate,
  getPublishedCourses,
  markLessonComplete,
  submitCourseQuiz,
} from "../controllers/course.controller.js"
import { protectRoute } from "../middlewares/protectRoute.js"

const router = Router()

router.get("/", getPublishedCourses)
router.get("/me/enrollments", protectRoute, getCourseEnrollments)
router.get("/:slug", getCourseBySlug)
router.post("/:slug/enroll", protectRoute, enrollInCourse)
router.get("/:slug/learn", protectRoute, getCourseLearningContent)
router.patch("/:slug/lessons/:lessonId/progress", protectRoute, markLessonComplete)
router.post("/:slug/quiz", protectRoute, submitCourseQuiz)
router.get("/:slug/certificate", protectRoute, getCourseCertificate)

export default router
