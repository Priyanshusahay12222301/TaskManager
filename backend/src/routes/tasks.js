import express from 'express';
import { z } from 'zod';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';
import { logActivity } from '../utils/activity.js';

const router = express.Router();

const taskUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.userId': req.user.id });
    const projectIds = projects.map(project => project._id);
    const tasks = await Task.find({ projectId: { $in: projectIds } });
    return res.json(tasks.map(task => task.toJSON()));
  } catch (error) {
    return next(error);
  }
});

router.patch('/:taskId', requireAuth, async (req, res, next) => {
  try {
    const payload = taskUpdateSchema.parse(req.body);
    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const project = await Project.findOne({
      _id: task.projectId,
      'members.userId': req.user.id,
    });

    if (!project) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const member = project.members.find(
      current => current.userId.toString() === req.user.id
    );
    const isAdmin = member?.role === 'ADMIN';
    const isAssignee = task.assigneeId?.toString() === req.user.id;
    const isCreator = task.createdBy.toString() === req.user.id;

    if (!isAdmin && !isAssignee && !isCreator) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    Object.assign(task, payload);
    await task.save();

    await logActivity({
      projectId: project._id,
      userId: req.user.id,
      action: `updated task ${task.title}`,
    });

    return res.json(task.toJSON());
  } catch (error) {
    return next(error);
  }
});

router.delete('/:taskId', requireAuth, async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const project = await Project.findOne({
      _id: task.projectId,
      'members.userId': req.user.id,
    });

    if (!project) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const member = project.members.find(
      current => current.userId.toString() === req.user.id
    );
    const isAdmin = member?.role === 'ADMIN';
    const isCreator = task.createdBy.toString() === req.user.id;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await task.deleteOne();

    await logActivity({
      projectId: project._id,
      userId: req.user.id,
      action: `deleted task ${task.title}`,
    });

    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
