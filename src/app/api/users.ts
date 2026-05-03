import { apiRequest } from './client';
import { User } from '../types';

export async function fetchUsers() {
  return apiRequest<User[]>('/users');
}
