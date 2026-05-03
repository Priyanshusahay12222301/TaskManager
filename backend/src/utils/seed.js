import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ActivityLog from '../models/ActivityLog.js';

const demoUsers = [
  { name: 'Alex Johnson', email: 'alex@example.com', avatarSeed: 'Alex' },
  { name: 'Sarah Chen', email: 'sarah@example.com', avatarSeed: 'Sarah' },
  { name: 'Michael Brown', email: 'michael@example.com', avatarSeed: 'Michael' },
  { name: 'Emily Davis', email: 'emily@example.com', avatarSeed: 'Emily' },
];

function avatarUrl(seed) {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
}

export async function seedDatabase() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash('password', 10);
  const users = await User.insertMany(
    demoUsers.map(user => ({
      name: user.name,
      email: user.email,
      passwordHash,
      avatar: avatarUrl(user.avatarSeed),
    }))
  );

  const [alex, sarah, michael, emily] = users;

  const projects = await Project.insertMany([
    {
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design',
      status: 'ACTIVE',
      deadline: '2026-06-15',
      createdBy: alex._id,
      members: [
        { userId: alex._id, role: 'ADMIN', joinedAt: '2026-04-01T10:00:00Z' },
        { userId: sarah._id, role: 'MEMBER', joinedAt: '2026-04-02T09:00:00Z' },
        { userId: michael._id, role: 'MEMBER', joinedAt: '2026-04-02T09:00:00Z' },
      ],
    },
    {
      name: 'Mobile App Launch',
      description: 'Development and launch of iOS and Android applications',
      status: 'ACTIVE',
      deadline: '2026-07-30',
      createdBy: alex._id,
      members: [
        { userId: alex._id, role: 'ADMIN', joinedAt: '2026-03-15T14:00:00Z' },
        { userId: emily._id, role: 'MEMBER', joinedAt: '2026-03-16T10:00:00Z' },
      ],
    },
  ]);

  const [websiteProject, mobileProject] = projects;

  await Task.insertMany([
    {
      projectId: websiteProject._id,
      assigneeId: sarah._id,
      title: 'Design new homepage mockup',
      description: 'Create modern, responsive homepage design',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: '2026-05-10',
      createdBy: alex._id,
      createdAt: '2026-04-05T10:00:00Z',
    },
    {
      projectId: websiteProject._id,
      assigneeId: michael._id,
      title: 'Set up development environment',
      description: 'Configure React and Tailwind setup',
      status: 'DONE',
      priority: 'MEDIUM',
      dueDate: '2026-04-20',
      createdBy: alex._id,
      createdAt: '2026-04-03T09:00:00Z',
    },
    {
      projectId: websiteProject._id,
      assigneeId: alex._id,
      title: 'Implement navigation component',
      description: 'Build responsive navigation with mobile menu',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2026-05-15',
      createdBy: alex._id,
      createdAt: '2026-04-10T11:00:00Z',
    },
    {
      projectId: mobileProject._id,
      assigneeId: emily._id,
      title: 'Finalize onboarding screens',
      description: 'Design onboarding flow for new users',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      dueDate: '2026-05-22',
      createdBy: alex._id,
      createdAt: '2026-04-12T08:00:00Z',
    },
  ]);

  await ActivityLog.insertMany([
    {
      projectId: websiteProject._id,
      userId: alex._id,
      action: 'created the Website Redesign project',
      timestamp: '2026-04-01T10:00:00Z',
    },
    {
      projectId: websiteProject._id,
      userId: sarah._id,
      action: 'updated the homepage mockup',
      timestamp: '2026-04-08T09:30:00Z',
    },
    {
      projectId: mobileProject._id,
      userId: emily._id,
      action: 'submitted onboarding screens for review',
      timestamp: '2026-04-15T13:15:00Z',
    },
  ]);
}
