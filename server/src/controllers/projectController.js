import * as svc from '../services/projectService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listProjects = asyncHandler(async (req, res) =>
  res.json(await svc.listProjects({ status: req.query.status, client: req.query.client }))
);
export const getProject = asyncHandler(async (req, res) => res.json(await svc.getProject(req.params.id)));
export const createProject = asyncHandler(async (req, res) => res.status(201).json(await svc.createProject(req.body)));
export const updateProject = asyncHandler(async (req, res) => res.json(await svc.updateProject(req.params.id, req.body)));
export const deleteProject = asyncHandler(async (req, res) => res.json(await svc.deleteProject(req.params.id)));
