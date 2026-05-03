import express from 'express';
import { z } from 'zod';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';

const router = express.Router();

const projectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(''),
  status: z.enum(['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']),
  deadline: z.string().min(4),
});

const projectUpdateSchema = projectSchema.partial();

const memberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'MEMBER']),
});

const memberUpdateSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']),
});

const taskSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  assigneeId: z.string().nullable().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  dueDate: z.string().nullable().optional(),
});

function findMember(project, userId) {
  return project.members.find(member => member.userId.toString() === userId);
}

async function findProjectForUser(projectId, userId) {
  const project = await Project.findById(projectId);
  if (!project) return null;
  const member = findMember(project, userId);
  if (!member) return null;
  return { project, member };
}

function ensureAdmin(member) {
  return member?.role === 'ADMIN';
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.userId': req.user.id });
    return res.json(projects.map(project => project.toJSON()));
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const payload = projectSchema.parse(req.body);
    const project = await Project.create({
      ...payload,
      createdBy: req.user.id,
      createdAt: new Date().toISOString(),
      members: [
        { userId: req.user.id, role: 'ADMIN', joinedAt: new Date().toISOString() },
      ],
    });

    await logActivity({
      projectId: project._id,
      userId: req.user.id,
      action: `created the ${project.name} project`,
    });

    return res.status(201).json(project.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.get('/:projectId', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.json(data.project.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.patch('/:projectId', requireAuth, async (req, res, next) => {
  try {
    const payload = projectUpdateSchema.parse(req.body);
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!ensureAdmin(data.member)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const project = data.project;

    Object.assign(project, payload);
    await project.save();

    await logActivity({
      projectId: project._id,
      userId: req.user.id,
      action: `updated project details for ${project.name}`,
    });

    return res.json(project.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete('/:projectId', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!ensureAdmin(data.member)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const project = data.project;

    await Task.deleteMany({ projectId: project._id });
    await project.deleteOne();

    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.get('/:projectId/tasks', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const tasks = await Task.find({ projectId: data.project._id });
    return res.json(tasks.map(task => task.toJSON()));
  } catch (error) {
    return next(error);
  }
});

router.post('/:projectId/tasks', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const payload = taskSchema.parse(req.body);
    const task = await Task.create({
      ...payload,
      projectId: data.project._id,
      status: 'TODO',
      createdBy: req.user.id,
      createdAt: new Date().toISOString(),
    });

    await logActivity({
      projectId: data.project._id,
      userId: req.user.id,
      action: `created task ${task.title}`,
    });

    return res.status(201).json(task.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.post('/:projectId/members', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!ensureAdmin(data.member)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const payload = memberSchema.parse(req.body);
    const user = await User.findOne({ email: payload.email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const alreadyMember = data.project.members.some(
      member => member.userId.toString() === user._id.toString()
    );

    if (alreadyMember) {
      return res.status(409).json({ message: 'User already a member' });
    }

    data.project.members.push({
      userId: user._id,
      role: payload.role,
      joinedAt: new Date().toISOString(),
    });
    await data.project.save();

    await logActivity({
      projectId: data.project._id,
      userId: req.user.id,
      action: `added ${user.name} to the project`,
    });

    return res.status(201).json(data.project.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.patch('/:projectId/members/:memberId', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!ensureAdmin(data.member)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const payload = memberUpdateSchema.parse(req.body);
    const member = findMember(data.project, req.params.memberId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    member.role = payload.role;
    await data.project.save();

    await logActivity({
      projectId: data.project._id,
      userId: req.user.id,
      action: `updated member role to ${payload.role}`,
    });

    return res.json(data.project.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete('/:projectId/members/:memberId', requireAuth, async (req, res, next) => {
  try {
    const data = await findProjectForUser(req.params.projectId, req.user.id);
    if (!data) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!ensureAdmin(data.member)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const member = findMember(data.project, req.params.memberId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const adminCount = data.project.members.filter(m => m.role === 'ADMIN').length;
    if (member.role === 'ADMIN' && adminCount <= 1) {
      return res.status(400).json({ message: 'Project must have at least one admin' });
    }

    data.project.members = data.project.members.filter(
      m => m.userId.toString() !== req.params.memberId
    );
    await data.project.save();

    await logActivity({
      projectId: data.project._id,
      userId: req.user.id,
      action: 'removed a member from the project',
    });

    return res.json(data.project.toJSON());
  } catch (error) {
    return next(error);
  }
});

export default router;
