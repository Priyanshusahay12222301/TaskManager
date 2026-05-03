import { apiRequest } from './client';
import { Task } from '../types';

export interface CreateTaskInput {
  title: string;
  description?: string;
  assigneeId?: string | null;
  priority: Task['priority'];
  dueDate?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: Task['status'];
  priority?: Task['priority'];
  assigneeId?: string | null;
  dueDate?: string | null;
}

export async function fetchTasks() {
  return apiRequest<Task[]>('/tasks');
}

export async function fetchProjectTasks(projectId: string) {
  return apiRequest<Task[]>(`/projects/${projectId}/tasks`);
}

export async function createProjectTask(projectId: string, payload: CreateTaskInput) {
  return apiRequest<Task>(`/projects/${projectId}/tasks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTask(taskId: string, payload: UpdateTaskInput) {
  return apiRequest<Task>(`/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
