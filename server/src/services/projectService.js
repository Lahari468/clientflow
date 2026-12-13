import mongoose from 'mongoose';
import Client from '../models/Client.js';
import Project, { PROJECT_STATUSES } from '../models/Project.js';
import Task from '../models/Task.js';
import { httpError } from '../utils/httpError.js';
import { pick } from '../utils/helpers.js';
import { emptyStats, statsForProjects, statsFromTasks } from '../utils/stats.js';

const FIELDS = ['title', 'description', 'client', 'startDate', 'deadline', 'status'];
const CLIENT_FIELDS = 'name email company';

async function assertClientExists(id) {
  if (!id) throw httpError(400, 'Client is required');
  if (!mongoose.isValidObjectId(id) || !(await Client.exists({ _id: id }))) {
    throw httpError(400, 'Selected client does not exist');
  }
}

export async function listProjects({ status, client } = {}) {
  const filter = {};
  if (status) {
    if (!PROJECT_STATUSES.includes(status)) throw httpError(400, 'Invalid status filter');
    filter.status = status;
  }
  if (client) {
    if (!mongoose.isValidObjectId(client)) throw httpError(400, 'Invalid client filter');
    filter.client = client;
  }
  const projects = await Project.find(filter).sort({ createdAt: -1 }).populate('client', CLIENT_FIELDS).lean();
  const stats = await statsForProjects(projects.map((p) => p._id));
  return projects.map((p) => ({ ...p, stats: stats.get(String(p._id)) || emptyStats() }));
}

export async function getProject(id) {
  const project = await Project.findById(id).populate('client', CLIENT_FIELDS).lean();
  if (!project) throw httpError(404, 'Project not found');
  const tasks = await Task.find({ project: project._id }).populate('project', 'title').sort({ createdAt: 1 }).lean();
  return { ...project, tasks, stats: statsFromTasks(tasks) };
}

export async function createProject(body) {
  const data = pick(body, FIELDS);
  await assertClientExists(data.client);
  const project = await Project.create(data);
  await project.populate('client', CLIENT_FIELDS);
  return { ...project.toObject(), stats: emptyStats() };
}

export async function updateProject(id, body) {
  const project = await Project.findById(id);
  if (!project) throw httpError(404, 'Project not found');
  const data = pick(body, FIELDS);
  if (data.client !== undefined) await assertClientExists(data.client);
  project.set(data);
  await project.save(); // runs validators, including deadline >= startDate
  await project.populate('client', CLIENT_FIELDS);
  const stats = await statsForProjects([project._id]);
  return { ...project.toObject(), stats: stats.get(String(project._id)) || emptyStats() };
}

export async function deleteProject(id) {
  const project = await Project.findById(id);
  if (!project) throw httpError(404, 'Project not found');
  const { deletedCount } = await Task.deleteMany({ project: project._id });
  await project.deleteOne();
  return { message: 'Project deleted', deletedTasks: deletedCount };
}
