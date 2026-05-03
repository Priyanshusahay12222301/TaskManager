import { apiRequest } from './client';
import { Project } from '../types';

export interface CreateProjectInput {
  name: string;
  description: string;
  status: Project['status'];
  deadline: string;
}

export async function fetchProjects() {
  return apiRequest<Project[]>('/projects');
}

export async function fetchProject(projectId: string) {
  return apiRequest<Project>(`/projects/${projectId}`);
}

export async function createProject(payload: CreateProjectInput) {
  return apiRequest<Project>('/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface AddMemberInput {
  email: string;
  role: 'ADMIN' | 'MEMBER';
}

export async function addProjectMember(projectId: string, payload: AddMemberInput) {
  return apiRequest<Project>(`/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function removeProjectMember(projectId: string, memberId: string) {
  return apiRequest<Project>(`/projects/${projectId}/members/${memberId}`, {
    method: 'DELETE',
  });
}
