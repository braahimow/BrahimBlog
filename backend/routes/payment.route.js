import { Router } from "express"
import {
  createCourseCheckout,
  verifyCourseCheckout,
} from "../controllers/payment.controller.js"
import { protectRoute } from "../middlewares/protectRoute.js"

const router = Router()

router.post("/courses/:slug/checkout", protectRoute, createCourseCheckout)
router.get("/checkout-sessions/:sessionId", protectRoute, verifyCourseCheckout)

export default router
