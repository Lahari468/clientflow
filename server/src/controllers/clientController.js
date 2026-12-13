import * as svc from '../services/clientService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listClients = asyncHandler(async (req, res) => res.json(await svc.listClients({ search: req.query.search })));
export const getClient = asyncHandler(async (req, res) => res.json(await svc.getClient(req.params.id)));
export const createClient = asyncHandler(async (req, res) => res.status(201).json(await svc.createClient(req.body)));
export const updateClient = asyncHandler(async (req, res) => res.json(await svc.updateClient(req.params.id, req.body)));
export const deleteClient = asyncHandler(async (req, res) => res.json(await svc.deleteClient(req.params.id)));
