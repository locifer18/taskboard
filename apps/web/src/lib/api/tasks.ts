import { apiClient } from './client';
import type { CreateTaskRequest, UpdateTaskRequest, TaskResponse, ListTasksResponse } from '@taskboard/core';

export async function createTask(req: CreateTaskRequest): Promise<TaskResponse> {
  return apiClient.post<TaskResponse>('/api/tasks', req);
}

export async function getTask(id: string): Promise<TaskResponse> {
  return apiClient.get<TaskResponse>(`/api/tasks/${id}`);
}

export async function listTasks(status?: string): Promise<ListTasksResponse> {
  const query = status ? `?status=${status}` : '';
  return apiClient.get<ListTasksResponse>(`/api/tasks${query}`);
}

export async function updateTask(id: string, req: UpdateTaskRequest): Promise<TaskResponse> {
  return apiClient.patch<TaskResponse>(`/api/tasks/${id}`, req);
}

export async function deleteTask(id: string): Promise<void> {
  await apiClient.delete(`/api/tasks/${id}`);
}
