import { db } from '../../database/db';
import { tasks as tasksTable, users } from '../../database/schema';
import { eq, and } from 'drizzle-orm';
import { generateId, ApiErrorClass, createTaskSchema, updateTaskSchema } from '@taskboard/core';
import type { CreateTaskRequest, UpdateTaskRequest, TaskStatus } from '@taskboard/core';

interface TenantContext {
  tenantId: string;
  userId: string;
}

export async function createTask(payload: CreateTaskRequest, tenantContext: TenantContext) {
  const validated = createTaskSchema.parse(payload);
  const taskId = validated.id || generateId();

  // Verify assignee belongs to same tenant if provided
  if (validated.assigneeId) {
    const assignee = await db.query.users.findFirst({
      where: eq(users.id, validated.assigneeId),
    });

    if (!assignee || assignee.tenantId !== tenantContext.tenantId) {
      throw new ApiErrorClass('INVALID_ASSIGNEE', 'Assignee not found in this tenant');
    }
  }

  await db.insert(tasksTable).values({
    id: taskId,
    tenantId: tenantContext.tenantId,
    title: validated.title,
    description: validated.description || null,
    status: 'todo',
    assigneeId: validated.assigneeId || null,
  });

  const created = await db.query.tasks.findFirst({
    where: eq(tasksTable.id, taskId),
  });

  return created;
}

export async function getTask(id: string, tenantContext: TenantContext) {
  const task = await db.query.tasks.findFirst({
    where: and(eq(tasksTable.id, id), eq(tasksTable.tenantId, tenantContext.tenantId)),
  });

  if (!task) {
    throw new ApiErrorClass('NOT_FOUND', 'Task not found');
  }

  return task;
}

export async function listTasks(
  tenantContext: TenantContext,
  query?: { status?: string; assigneeId?: string; limit?: number; offset?: number }
) {
  let query_obj = eq(tasksTable.tenantId, tenantContext.tenantId);

  if (query?.status) {
    query_obj = and(query_obj, eq(tasksTable.status, query.status as TaskStatus));
  }

  if (query?.assigneeId) {
    query_obj = and(query_obj, eq(tasksTable.assigneeId, query.assigneeId));
  }

  const items = await db.query.tasks.findMany({
    where: query_obj,
    limit: query?.limit || 50,
    offset: query?.offset || 0,
  });

  const totalResult = await db.query.tasks.findMany({
    where: query_obj,
  });

  return {
    items,
    total: totalResult.length,
  };
}

export async function updateTask(id: string, payload: UpdateTaskRequest, tenantContext: TenantContext) {
  const validated = updateTaskSchema.parse(payload);

  // Verify task exists and belongs to tenant
  const task = await getTask(id, tenantContext);

  // Verify assignee if provided
  if (validated.assigneeId) {
    const assignee = await db.query.users.findFirst({
      where: eq(users.id, validated.assigneeId),
    });

    if (!assignee || assignee.tenantId !== tenantContext.tenantId) {
      throw new ApiErrorClass('INVALID_ASSIGNEE', 'Assignee not found in this tenant');
    }
  }

  const updates: Partial<typeof task> = {};
  if (validated.title !== undefined) updates.title = validated.title;
  if (validated.description !== undefined) updates.description = validated.description;
  if (validated.status !== undefined) updates.status = validated.status;
  if (validated.assigneeId !== undefined) updates.assigneeId = validated.assigneeId;
  updates.updatedAt = new Date();

  await db
    .update(tasksTable)
    .set(updates)
    .where(and(eq(tasksTable.id, id), eq(tasksTable.tenantId, tenantContext.tenantId)));

  const updated = await getTask(id, tenantContext);
  return updated;
}

export async function deleteTask(id: string, tenantContext: TenantContext) {
  // Verify task exists
  await getTask(id, tenantContext);

  await db
    .delete(tasksTable)
    .where(and(eq(tasksTable.id, id), eq(tasksTable.tenantId, tenantContext.tenantId)));
}
