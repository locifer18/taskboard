import { json } from '@sveltejs/kit';
import { registerSchema } from '@taskboard/core';
import { generateId, signJWT, ApiErrorClass } from '@taskboard/core';
import bcrypt from 'bcryptjs';
import { db } from '$lib/database';
import { users, tenants } from '$lib/database/schema';
import { eq } from 'drizzle-orm';

export async function POST({ request }) {
  try {
    const body = await request.json();
    const payload = registerSchema.parse(body);

    // Create tenant
    const tenantId = generateId();
    const userId = generateId();

    // Check email uniqueness
    const existing = await db.query.users.findFirst({
      where: eq(users.email, payload.email),
    });

    if (existing) {
      return json(
        { error: { code: 'EMAIL_TAKEN', message: 'Email already registered' } },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(payload.password, 10);

    // Create tenant
    await db.insert(tenants).values({
      id: tenantId,
      name: `Workspace-${tenantId}`,
    });

    // Create user
    await db.insert(users).values({
      id: userId,
      tenantId,
      email: payload.email,
      passwordHash,
    });

    // Sign JWT
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const token = signJWT(
      {
        userId,
        email: payload.email,
        tenantId,
      },
      secret,
      24 * 60 * 60
    );

    return json(
      {
        user: {
          id: userId,
          email: payload.email,
          tenantId,
        },
        token,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Register error:', err);
    return json(
      { error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } },
      { status: 500 }
    );
  }
}
