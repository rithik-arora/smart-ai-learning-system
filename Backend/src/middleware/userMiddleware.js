import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { redisClient } from "../config/redis.js";

const userMiddleware = async (req, res, next) => {
  try {
    // Check both cookie and Authorization header
    let token = req.cookies?.token;
    if (!token && req.headers?.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
        token = parts[1];
      }
    }

    // ❌ No token
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is not present"
      });
    }

    // 🔐 Verify JWT
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_KEY);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Token expired"
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid token"
      });
    }

    const { _id } = payload;

    if (!_id) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload"
      });
    }

    // 🔥 Redis blacklist check (SAFE VERSION)
    if (redisClient?.isOpen) {
      try {
        const isBlocked = await redisClient.get(`token:${token}`);

        if (isBlocked) {
          return res.status(401).json({
            success: false,
            message: "Token has been revoked (logged out)"
          });
        }
      } catch (redisError) {
        // ✅ DO NOT break app if Redis fails
        console.warn("Redis error, skipping blacklist check:", redisError.message);
      }
    }

    // 🔍 Check user exists
    const user = await User.findById(_id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User does not exist"
      });
    }

    // ✅ Attach user
    req.user = user;
    req.userId = _id;

    next();

  } catch (error) {
    console.error("User middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication error"
    });
  }
};

export default userMiddleware;
