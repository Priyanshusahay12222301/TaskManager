import express from 'express';
import User from '../models/User.js';
import Project from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.userId': req.user.id });
    const userIds = new Set();

    projects.forEach(project => {
      project.members.forEach(member => userIds.add(member.userId.toString()));
    });

    const users = await User.find({ _id: { $in: Array.from(userIds) } });
    return res.json(users.map(user => user.toJSON()));
  } catch (error) {
    return next(error);
  }
});

export default router;
