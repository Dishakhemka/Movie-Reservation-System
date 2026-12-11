import bcrypt from "bcrypt";
import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import prisma from "../../config/database.js";
import { HttpError } from "../../utils/http-error.js";

const accessSecret = process.env.JWT_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET || accessSecret;
if (!accessSecret) throw new Error("JWT_SECRET is missing from environment variables");

const ACCESS_TTL = "15m";
const REFRESH_DAYS = 30;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function issueTokens(userId: string, sessionId: string) {
  const accessToken = jwt.sign({ userId, sessionId, type: "access" }, accessSecret!, { expiresIn: ACCESS_TTL });
  const refreshToken = jwt.sign({ userId, sessionId, type: "refresh" }, refreshSecret!, { expiresIn: `${REFRESH_DAYS}d` });
  return { accessToken, refreshToken };
}

export async function registerUser(name: string, email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    return await prisma.user.create({
      data: { name, email, password: passwordHash },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      throw new HttpError(409, "Email is already registered");
    }
    throw error;
  }
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw new HttpError(401, "Invalid email or password");
  const sessionId = randomUUID();
  const tokens = issueTokens(user.id, sessionId);
  await prisma.authSession.create({
    data: {
      id: sessionId,
      userId: user.id,
      refreshTokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return { ...tokens, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export async function refreshUserSession(token: string) {
  let claims: { userId: string; sessionId: string; type: string };
  try {
    claims = jwt.verify(token, refreshSecret!) as typeof claims;
  } catch {
    throw new HttpError(401, "Invalid or expired refresh token");
  }
  if (claims.type !== "refresh") throw new HttpError(401, "Invalid refresh token");
  const session = await prisma.authSession.findUnique({ where: { id: claims.sessionId }, include: { user: true } });
  if (!session || session.userId !== claims.userId || session.revokedAt || session.expiresAt <= new Date() || session.refreshTokenHash !== hashToken(token)) {
    throw new HttpError(401, "Session expired; please log in again");
  }
  const tokens = issueTokens(session.userId, session.id);
  const rotated = await prisma.authSession.updateMany({ where: {
    id: session.id,
    refreshTokenHash: hashToken(token),
    revokedAt: null,
    expiresAt: { gt: new Date() },
  }, data: {
    refreshTokenHash: hashToken(tokens.refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  } });
  if (rotated.count !== 1) throw new HttpError(401, "Refresh token was already used; please log in again");
  return { ...tokens, user: { id: session.user.id, name: session.user.name, email: session.user.email, role: session.user.role } };
}

export async function getSessionUser(sessionId: string, userId: string) {
  const session = await prisma.authSession.findFirst({ where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } }, include: { user: { select: { id: true, name: true, email: true, role: true, createdAt: true } } } });
  return session?.user ?? null;
}

export async function revokeSession(sessionId: string, userId: string) {
  await prisma.authSession.updateMany({ where: { id: sessionId, userId, revokedAt: null }, data: { revokedAt: new Date() } });
}
