import { json } from '@sveltejs/kit';
import { loginSchema } from '@taskboard/core';
import { signJWT, ApiErrorClass } from '@taskboard/core';
import bcrypt from 'bcryptjs';
import { db } from '$lib/database';
import { users } from '$lib/database/schema';
import { eq } from 'drizzle-orm';

export async function POST({ request }) {
  try {
    const body = await request.json();
    const payload = loginSchema.parse(body);

    const user = await db.query.users.findFirst({
      where: eq(users.email, payload.email),
    });

    if (!user) {
      return json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(payload.password, user.passwordHash);

    if (!isValid) {
      return json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
        { status: 401 }
      );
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

    return json(
      {
        user: {
          id: user.id,
          email: user.email,
          tenantId: user.tenantId,
        },
        token,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('Login error:', err);
    return json(
      { error: { code: 'INTERNAL_ERROR', message: 'Login failed' } },
      { status: 500 }
    );
  }
}
