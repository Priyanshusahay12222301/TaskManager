import express from 'express';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.userId': req.user.id });
    const projectIds = projects.map(project => project._id);

    const tasks = await Task.find({ projectId: { $in: projectIds } });
    const activityLogs = await ActivityLog.find({ projectId: { $in: projectIds } })
      .sort({ timestamp: -1 })
      .limit(25);

    const userIds = new Set();
    projects.forEach(project => {
      project.members.forEach(member => userIds.add(member.userId.toString()));
    });

    const users = await User.find({ _id: { $in: Array.from(userIds) } });

    return res.json({
      projects: projects.map(project => project.toJSON()),
      tasks: tasks.map(task => task.toJSON()),
      activityLogs: activityLogs.map(log => log.toJSON()),
      users: users.map(user => user.toJSON()),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
