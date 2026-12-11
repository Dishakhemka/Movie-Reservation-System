import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getSessionUser } from "../modules/auth/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: { id: string; name: string; email: string; role: string; createdAt: Date };
      authSessionId?: string;
    }
  }
}

const accessSecret = process.env.JWT_SECRET;

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token || !accessSecret) return res.status(401).json({ success: false, message: "Authentication required" });
  let claims: { userId: string; sessionId: string; type: string };
  try {
    claims = jwt.verify(token, accessSecret) as typeof claims;
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired access token" });
  }
  if (claims.type !== "access" || typeof claims.userId !== "string" || typeof claims.sessionId !== "string") {
    return res.status(401).json({ success: false, message: "Invalid access token" });
  }
  const user = await getSessionUser(claims.sessionId, claims.userId);
  if (!user) return res.status(401).json({ success: false, message: "Session expired; please log in again" });
  req.authUser = user;
  req.authSessionId = claims.sessionId;
  return next();
}
