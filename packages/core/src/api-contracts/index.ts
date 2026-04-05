import type { CreateTaskRequest, UpdateTaskRequest, TaskResponse } from '../schemas/tasks';
import type { RegisterRequest, LoginRequest, AuthResponse } from '../schemas/auth';

export interface AuthApi {
  register(req: RegisterRequest): Promise<AuthResponse>;
  login(req: LoginRequest): Promise<AuthResponse>;
}

export interface TasksApi {
  createTask(req: CreateTaskRequest): Promise<TaskResponse>;
  getTask(id: string): Promise<TaskResponse>;
  listTasks(query?: { status?: string; assigneeId?: string; limit?: number; offset?: number }): Promise<{ items: TaskResponse[]; total: number }>;
  updateTask(id: string, req: UpdateTaskRequest): Promise<TaskResponse>;
  deleteTask(id: string): Promise<void>;
}
