import Client from '../models/Client.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import asyncHandler from '../utils/asyncHandler.js';
import { emptyStats, statsForProjects } from '../utils/stats.js';

// Every number is computed live from the database
export const getDashboard = asyncHandler(async (req, res) => {
  const [totalClients, totalProjects, activeProjects, pendingTasks, inProgressTasks, completedTasks, overdueTasks, recent] =
    await Promise.all([
      Client.countDocuments(),
      Project.countDocuments(),
      Project.countDocuments({ status: 'Active' }),
      Task.countDocuments({ status: 'Pending' }),
      Task.countDocuments({ status: 'In Progress' }),
      Task.countDocuments({ status: 'Completed' }),
      Task.countDocuments({ status: { $ne: 'Completed' }, dueDate: { $lt: new Date() } }),
      Project.find().sort({ createdAt: -1 }).limit(5).populate('client', 'name email company').lean(),
    ]);
  const stats = await statsForProjects(recent.map((p) => p._id));
  res.json({
    totalClients,
    totalProjects,
    activeProjects,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    overdueTasks,
    recentProjects: recent.map((p) => ({ ...p, stats: stats.get(String(p._id)) || emptyStats() })),
  });
});
