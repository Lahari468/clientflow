import Client from '../models/Client.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { httpError } from '../utils/httpError.js';
import { pick, escapeRegex } from '../utils/helpers.js';

const FIELDS = ['name', 'email', 'company', 'phone', 'address'];

export async function listClients({ search } = {}) {
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(String(search)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { company: rx }];
  }
  const clients = await Client.find(filter).sort({ createdAt: -1 }).lean();
  const counts = await Project.aggregate([{ $group: { _id: '$client', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return clients.map((c) => ({ ...c, projectCount: map.get(String(c._id)) || 0 }));
}

export async function getClient(id) {
  const client = await Client.findById(id).lean();
  if (!client) throw httpError(404, 'Client not found');
  const projectCount = await Project.countDocuments({ client: client._id });
  return { ...client, projectCount };
}

export async function createClient(body) {
  const client = await Client.create(pick(body, FIELDS));
  return { ...client.toObject(), projectCount: 0 };
}

export async function updateClient(id, body) {
  const client = await Client.findById(id);
  if (!client) throw httpError(404, 'Client not found');
  client.set(pick(body, FIELDS));
  await client.save();
  const projectCount = await Project.countDocuments({ client: client._id });
  return { ...client.toObject(), projectCount };
}

// Cascade: removes the client's projects and their tasks
export async function deleteClient(id) {
  const client = await Client.findById(id);
  if (!client) throw httpError(404, 'Client not found');
  const projectIds = await Project.find({ client: client._id }).distinct('_id');
  await Task.deleteMany({ project: { $in: projectIds } });
  await Project.deleteMany({ client: client._id });
  await client.deleteOne();
  return { message: 'Client deleted', deletedProjects: projectIds.length };
}
