import bcrypt from 'bcryptjs';
import { db } from '../../database/db';
import { users, tenants } from '../../database/schema';
import { eq, and } from 'drizzle-orm';
import { generateId, signJWT, ApiErrorClass } from '@taskboard/core';

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function registerUser(payload: RegisterPayload) {
  const { email, password } = payload;

  // Create default tenant for this user
  const tenantId = generateId();
  const userId = generateId();

  // Check if email already exists in any tenant (for simplicity, enforce global uniqueness)
  // In production, you might want per-tenant uniqueness
  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existing) {
    throw new ApiErrorClass('EMAIL_TAKEN', 'Email already registered', { field: 'email' });
  }

  // Create tenant
  await db.insert(tenants).values({
    id: tenantId,
    name: `Workspace-${tenantId}`,
  });

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user
  await db.insert(users).values({
    id: userId,
    tenantId,
    email,
    passwordHash,
  });

  // Sign JWT
  const secret = process.env.JWT_SECRET || 'your-secret-key';
  const token = signJWT(
    {
      userId,
      email,
      tenantId,
    },
    secret,
    24 * 60 * 60
  );

  return {
    user: {
      id: userId,
      email,
      tenantId,
    },
    token,
  };
}

export async function loginUser(payload: LoginPayload) {
  const { email, password } = payload;

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (!user) {
    throw new ApiErrorClass("INVALID_CREDENTIALS", 'Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);

  if (!isValid) {
    throw new ApiErrorClass('INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const secret = process.env.JWT_SECRET || 'your-secret-key';
  const token = signJWT(
    {
      userId: user.id,
      email: user.email,
      tenantId: user.tenantId,
    },
    secret,
    24 * 60 * 60
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
    },
    token,
  };
}
