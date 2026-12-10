import { Router } from "express";
import { createPost, deletePost, getAllPosts, getPostById, getUserPosts, updatePost  } from "../controllers/post.controller.js";
import { protectRoute, rejectDisabledSession } from "../middlewares/protectRoute.js"
import { requirePermission } from "../middlewares/requirePermission.js"

const router = Router()

router.get("/", rejectDisabledSession, getAllPosts);
router.get("/:id", rejectDisabledSession, getPostById);
router.get("/user/:username", rejectDisabledSession, getUserPosts);
router.post("/create", protectRoute, requirePermission("blogs", "create"), createPost);
router.put("/:id", protectRoute, requirePermission("blogs", "update"), updatePost);
router.delete("/:id", protectRoute, requirePermission("blogs", "delete"), deletePost);

export default router;
