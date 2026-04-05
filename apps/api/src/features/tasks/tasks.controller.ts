import { Request, Response } from 'express';
import * as TaskService from './tasks.service';
import { ApiErrorClass } from '@taskboard/core';
import { ZodError } from 'zod';

function handleError(err: unknown, res: Response, fallbackMsg: string) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.errors[0].message } });
  }
  if (err instanceof ApiErrorClass) {
    const status = err.code === 'NOT_FOUND' ? 404 : err.code === 'UNAUTHORIZED' ? 401 : 400;
    return res.status(status).json({ error: err.toJSON() });
  }
  console.error(fallbackMsg, err);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: fallbackMsg } });
}

export async function createTask(req: Request, res: Response) {
  try {
    if (!req.tenantContext) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No tenant context' } });
    const result = await TaskService.createTask(req.body, req.tenantContext);
    res.status(201).json(result);
  } catch (err) { handleError(err, res, 'Failed to create task'); }
}

export async function getTask(req: Request, res: Response) {
  try {
    if (!req.tenantContext) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No tenant context' } });
    const result = await TaskService.getTask(req.params.id, req.tenantContext);
    res.status(200).json(result);
  } catch (err) { handleError(err, res, 'Failed to get task'); }
}

export async function listTasks(req: Request, res: Response) {
  try {
    if (!req.tenantContext) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No tenant context' } });
    const query = {
      status: req.query.status as string | undefined,
      assigneeId: req.query.assigneeId as string | undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    };
    const result = await TaskService.listTasks(req.tenantContext, query);
    res.status(200).json(result);
  } catch (err) { handleError(err, res, 'Failed to list tasks'); }
}

export async function updateTask(req: Request, res: Response) {
  try {
    if (!req.tenantContext) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No tenant context' } });
    const result = await TaskService.updateTask(req.params.id, req.body, req.tenantContext);
    res.status(200).json(result);
  } catch (err) { handleError(err, res, 'Failed to update task'); }
}

export async function deleteTask(req: Request, res: Response) {
  try {
    if (!req.tenantContext) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No tenant context' } });
    await TaskService.deleteTask(req.params.id, req.tenantContext);
    res.status(204).send();
  } catch (err) { handleError(err, res, 'Failed to delete task'); }
}
