import * as svc from '../services/taskService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listTasks = asyncHandler(async (req, res) =>
  res.json(await svc.listTasks({ project: req.query.project, status: req.query.status }))
);
export const getTask = asyncHandler(async (req, res) => res.json(await svc.getTask(req.params.id)));
export const createTask = asyncHandler(async (req, res) => res.status(201).json(await svc.createTask(req.body)));
export const updateTask = asyncHandler(async (req, res) => res.json(await svc.updateTask(req.params.id, req.body)));
export const updateTaskStatus = asyncHandler(async (req, res) =>
  res.json(await svc.updateTaskStatus(req.params.id, (req.body || {}).status))
);
export const deleteTask = asyncHandler(async (req, res) => res.json(await svc.deleteTask(req.params.id)));
