import { Router } from 'express';
import mongoose from 'mongoose';
import { httpError } from '../utils/httpError.js';
import * as clients from '../controllers/clientController.js';
import * as projects from '../controllers/projectController.js';
import * as tasks from '../controllers/taskController.js';
import { getDashboard } from '../controllers/dashboardController.js';

const validateId = (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(httpError(400, 'Invalid id'));

const clientRouter = Router();
clientRouter.param('id', validateId);
clientRouter.route('/').get(clients.listClients).post(clients.createClient);
clientRouter.route('/:id').get(clients.getClient).put(clients.updateClient).delete(clients.deleteClient);

const projectRouter = Router();
projectRouter.param('id', validateId);
projectRouter.route('/').get(projects.listProjects).post(projects.createProject);
projectRouter.route('/:id').get(projects.getProject).put(projects.updateProject).delete(projects.deleteProject);

const taskRouter = Router();
taskRouter.param('id', validateId);
taskRouter.route('/').get(tasks.listTasks).post(tasks.createTask);
taskRouter.patch('/:id/status', tasks.updateTaskStatus);
taskRouter.route('/:id').get(tasks.getTask).put(tasks.updateTask).delete(tasks.deleteTask);

const router = Router();
router.get('/health', (req, res) => res.json({ status: 'ok', workspace: 'demo' }));
router.get('/dashboard', getDashboard);
router.use('/clients', clientRouter);
router.use('/projects', projectRouter);
router.use('/tasks', taskRouter);

export default router;
