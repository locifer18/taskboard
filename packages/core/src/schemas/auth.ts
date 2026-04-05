import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address').min(1),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type RegisterRequest = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1),
});

export type LoginRequest = z.infer<typeof loginSchema>;

export const authResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    tenantId: z.string(),
  }),
  token: z.string(),
});

export type AuthResponse = z.infer<typeof authResponseSchema>;
