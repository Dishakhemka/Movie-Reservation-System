import type { Request, Response } from "express";
import { loginUser, refreshUserSession, registerUser, revokeSession } from "./auth.service.js";
import { loginSchema, refreshSchema, registerSchema } from "./auth.validation.js";

const fail = (res: Response, status: number, message: string) => res.status(status).json({ success: false, message });

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, parsed.error.issues[0]?.message ?? "Invalid registration details");
  const user = await registerUser(parsed.data.name.trim(), parsed.data.email.trim().toLowerCase(), parsed.data.password);
  return res.status(201).json({ success: true, message: "Registration successful", data: user });
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, parsed.error.issues[0]?.message ?? "Invalid login details");
  const data = await loginUser(parsed.data.email.trim().toLowerCase(), parsed.data.password);
  return res.json({ success: true, message: "Login successful", data });
}

export async function refresh(req: Request, res: Response) {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "A refresh token is required");
  return res.json({ success: true, data: await refreshUserSession(parsed.data.refreshToken) });
}

export async function me(req: Request, res: Response) {
  return res.json({ success: true, data: req.authUser });
}

export async function logout(req: Request, res: Response) {
  if (req.authSessionId && req.authUser) await revokeSession(req.authSessionId, req.authUser.id);
  return res.json({ success: true, message: "Logged out successfully" });
}
