import { Router } from 'express';
import { createTask, getTask, listTasks, updateTask, deleteTask } from './tasks.controller';
import { requireAuth, authMiddleware } from '../../middleware/auth';
import { tenantMiddleware } from '../../middleware/tenant';

export const tasksRouter = Router();

tasksRouter.use(authMiddleware);
tasksRouter.use(requireAuth);
tasksRouter.use(tenantMiddleware);

tasksRouter.post('/', createTask);
tasksRouter.get('/', listTasks);
tasksRouter.get('/:id', getTask);
tasksRouter.patch('/:id', updateTask);
tasksRouter.delete('/:id', deleteTask);
