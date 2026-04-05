// Types
export type { Tenant, User, Task, TaskStatus, JWTPayload, ApiErrorResponse, ApiResponse } from './types/index';

// Schemas  
export {
  registerSchema,
  loginSchema,
  authResponseSchema,
  taskStatusSchema,
  createTaskSchema,
  updateTaskSchema,
  taskSchema,
  listTasksQuerySchema,
  listTasksResponseSchema,
} from './schemas/index';
export type {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskResponse,
  ListTasksQuery,
  ListTasksResponse,
} from './schemas/index';

// API Contracts
export type { AuthApi, TasksApi } from './api-contracts/index';

// Utils
export { signJWT, verifyJWT } from './utils/jwt';
export { generateId } from './utils/id-generator';
export { formatDate, parseISODate, formatDateShort } from './utils/date';
export { ApiErrorClass, normalizeError } from './utils/error';
