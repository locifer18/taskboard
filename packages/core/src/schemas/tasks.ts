import { z } from 'zod';

export const taskStatusSchema = z.enum(['todo', 'in_progress', 'done']);

export const createTaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
});

export type CreateTaskRequest = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  status: taskStatusSchema.optional(),
  assigneeId: z.string().optional().nullable(),
});

export type UpdateTaskRequest = z.infer<typeof updateTaskSchema>;

export const taskSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  assigneeId: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type TaskResponse = z.infer<typeof taskSchema>;

export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  assigneeId: z.string().optional(),
  limit: z.number().min(1).max(100).optional().default(50),
  offset: z.number().min(0).optional().default(0),
});

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const listTasksResponseSchema = z.object({
  items: z.array(taskSchema),
  total: z.number(),
});

export type ListTasksResponse = z.infer<typeof listTasksResponseSchema>;
