import { Router } from "express"
import { getPublishedServiceBySlug, getPublishedServices } from "../controllers/service.controller.js"

const router = Router()

router.get("/", getPublishedServices)
router.get("/:slug", getPublishedServiceBySlug)

export default router
