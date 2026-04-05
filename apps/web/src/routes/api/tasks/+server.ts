import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { verifyJWT } from '@taskboard/core';
import { db } from '$lib/database';
import { tasks } from '$lib/database/schema';
import { eq, and } from 'drizzle-orm';
import { createTaskSchema, updateTaskSchema, generateId } from '@taskboard/core';

function authMiddleware(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('UNAUTHORIZED');
  }

  const token = authHeader.slice(7);
  const secret = process.env.JWT_SECRET || 'your-secret-key';
  try {
    return verifyJWT(token, secret) as { userId: string; tenantId: string; email: string };
  } catch {
    throw new Error('INVALID_TOKEN');
  }
}

export const GET: RequestHandler = async ({ request }) => {
  try {
    const user = authMiddleware(request);
    const status = new URL(request.url).searchParams.get('status');

    let query_filter = eq(tasks.tenantId, user.tenantId);
    if (status) {
      query_filter = and(query_filter, eq(tasks.status, status as any));
    }

    const items = await db.query.tasks.findMany({
      where: query_filter,
      limit: 50,
    });

    return json({ items, total: items.length });
  } catch (err: any) {
    const status = err.message === 'UNAUTHORIZED' ? 401 : 500;
    return json({ error: { code: 'ERROR', message: String(err) } }, { status });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const user = authMiddleware(request);
    const body = await request.json();
    const payload = createTaskSchema.parse(body);

    const taskId = payload.id || generateId();

    await db.insert(tasks).values({
      id: taskId,
      tenantId: user.tenantId,
      title: payload.title,
      description: payload.description || null,
      status: 'todo',
      assigneeId: payload.assigneeId || null,
    });

    const created = await db.query.tasks.findFirst({
      where: eq(tasks.id, taskId),
    });

    return json(created, { status: 201 });
  } catch (err: any) {
    console.error('Create task error:', err);
    return json({ error: { code: 'ERROR', message: String(err) } }, { status: 500 });
  }
};

export const PATCH: RequestHandler = async ({ request, params }) => {
  try {
    const user = authMiddleware(request);
    const taskId = params.id;
    const body = await request.json();
    const payload = updateTaskSchema.parse(body);

    // Verify task belongs to tenant
    const task = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, taskId), eq(tasks.tenantId, user.tenantId)),
    });

    if (!task) {
      return json({ error: { code: 'NOT_FOUND', message: 'Task not found' } }, { status: 404 });
    }

    const updates: any = {};
    if (payload.title !== undefined) updates.title = payload.title;
    if (payload.description !== undefined) updates.description = payload.description;
    if (payload.status !== undefined) updates.status = payload.status;
    if (payload.assigneeId !== undefined) updates.assigneeId = payload.assigneeId;
    updates.updatedAt = new Date();

    await db.update(tasks).set(updates).where(eq(tasks.id, taskId));

    const updated = await db.query.tasks.findFirst({
      where: eq(tasks.id, taskId),
    });

    return json(updated);
  } catch (err: any) {
    console.error('Update task error:', err);
    return json({ error: { code: 'ERROR', message: String(err) } }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ request, params }) => {
  try {
    const user = authMiddleware(request);
    const taskId = params.id;

    // Verify task belongs to tenant
    const task = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, taskId), eq(tasks.tenantId, user.tenantId)),
    });

    if (!task) {
      return json({ error: { code: 'NOT_FOUND', message: 'Task not found' } }, { status: 404 });
    }

    await db.delete(tasks).where(eq(tasks.id, taskId));

    return json({ ok: true }, { status: 204 });
  } catch (err: any) {
    console.error('Delete task error:', err);
    return json({ error: { code: 'ERROR', message: String(err) } }, { status: 500 });
  }
};
