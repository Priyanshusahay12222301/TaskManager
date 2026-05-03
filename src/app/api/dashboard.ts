import { apiRequest } from './client';
import { ActivityLog, Project, Task, User } from '../types';

export interface DashboardData {
  tasks: Task[];
  projects: Project[];
  users: User[];
  activityLogs: ActivityLog[];
}

export async function fetchDashboard() {
  return apiRequest<DashboardData>('/dashboard');
}
