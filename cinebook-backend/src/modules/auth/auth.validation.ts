import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters").max(80),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must contain at least 8 characters").max(72, "Password must be 72 characters or fewer"),
});

export const loginSchema = z.object({ email: z.email("Enter a valid email address"), password: z.string().min(1, "Password is required") });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
