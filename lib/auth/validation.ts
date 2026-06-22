import { z } from "zod";

export const loginRequestSchema = z.object({
  username: z.string().min(1).max(255),
  password: z.string().min(1).max(255),
  deviceId: z.string().min(1).max(255),
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(1),
  deviceId: z.string().min(1).max(255),
});

export const logoutRequestSchema = z.object({
  refreshToken: z.string().min(1),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type LogoutRequest = z.infer<typeof logoutRequestSchema>;
