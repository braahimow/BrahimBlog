import jwt from "jsonwebtoken"
import User from "../models/user.model.js";
import TeamRolePolicy from "../models/teamRolePolicy.model.js";
import { normalizeRole } from "../utils/permissions.js";


export const protectRoute = async(req, res, next )=>{
  try {
    // Let's check if the user has a token or not
    const authorization = req.get("authorization")
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    const token = bearerToken || req.cookies?.access_token
    if(!token){
      return res.status(401).json({
        error: "Unauthorized: No Token Provided",
      });
    }
      //Let's Verify the token and get the users data
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if(!decoded){
      return res.status(401).json({
        error: "Unauthorized: Invalid Token"
      })
    }
    //Let's find the user by id
    const user = await User.findById(decoded.userId).select("-password");
    if(!user){
       return res.status(404).json({
        error: "User Not Found"
      })
    }
    if (user.isActive === false) {
      res.clearCookie("access_token")
      return res.status(403).json({ error: "Your account has been disabled" })
    }
    const userContext = user.toObject()
    const role = normalizeRole(userContext.role)
    if (role !== "owner") {
      const rolePolicy = await TeamRolePolicy.findOne({ role })
        .select("permissions")
        .lean()
      userContext.rolePermissionOverrides = rolePolicy?.permissions || []
    }
    const activityCutoff = new Date(Date.now() - 5 * 60 * 1000)
    if (!user.lastActiveAt || user.lastActiveAt < activityCutoff) {
      await User.updateOne(
        {
          _id: user._id,
          $or: [
            { lastActiveAt: { $lt: activityCutoff } },
            { lastActiveAt: { $exists: false } },
            { lastActiveAt: null },
          ],
        },
        { $set: { lastActiveAt: new Date() } },
      )
    }
    // Add the user to the request object for further use
    req.user=userContext;

    // move to the next middleware or controller function
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({
        error: "Unauthorized: Invalid or expired token"
      });
    }
    console.error(`Error in protect route middleware: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}

export const rejectDisabledSession = async (req, res, next) => {
  const token = req.cookies?.access_token
  if (!token) return next()

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.userId).select("isActive")

    if (user?.isActive === false) {
      res.clearCookie("access_token")
      return res.status(403).json({ error: "Your account has been disabled" })
    }

    return next()
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next()
    }

    console.error(`Error checking account status: ${error.message}`)
    return res.status(500).json({ error: "Unable to verify account status" })
  }
}