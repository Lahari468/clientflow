import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task, { TASK_STATUSES } from '../models/Task.js';
import { httpError } from '../utils/httpError.js';
import { pick } from '../utils/helpers.js';

const FIELDS = ['title', 'description', 'project', 'dueDate', 'status'];

async function assertProjectExists(id) {
  if (!id) throw httpError(400, 'Project is required');
  if (!mongoose.isValidObjectId(id) || !(await Project.exists({ _id: id }))) {
    throw httpError(400, 'Selected project does not exist');
  }
}

export async function listTasks({ project, status } = {}) {
  const filter = {};
  if (project) {
    if (!mongoose.isValidObjectId(project)) throw httpError(400, 'Invalid project filter');
    filter.project = project;
  }
  if (status) {
    if (!TASK_STATUSES.includes(status)) throw httpError(400, 'Invalid status filter');
    filter.status = status;
  }
  return Task.find(filter).populate('project', 'title').sort({ createdAt: -1 }).lean();
}

export async function getTask(id) {
  const task = await Task.findById(id).populate('project', 'title').lean();
  if (!task) throw httpError(404, 'Task not found');
  return task;
}

export async function createTask(body) {
  const data = pick(body, FIELDS);
  await assertProjectExists(data.project);
  const task = await Task.create(data);
  await task.populate('project', 'title');
  return task.toObject();
}

export async function updateTask(id, body) {
  const task = await Task.findById(id);
  if (!task) throw httpError(404, 'Task not found');
  const data = pick(body, FIELDS);
  if (data.project !== undefined) await assertProjectExists(data.project);
  task.set(data);
  await task.save();
  await task.populate('project', 'title');
  return task.toObject();
}

export async function updateTaskStatus(id, status) {
  if (!TASK_STATUSES.includes(status)) {
    throw httpError(400, `Status must be one of: ${TASK_STATUSES.join(', ')}`);
  }
  const task = await Task.findById(id);
  if (!task) throw httpError(404, 'Task not found');
  task.status = status;
  await task.save();
  await task.populate('project', 'title');
  return task.toObject();
}

export async function deleteTask(id) {
  const task = await Task.findById(id);
  if (!task) throw httpError(404, 'Task not found');
  await task.deleteOne();
  return { message: 'Task deleted' };
}
