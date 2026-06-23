import { Router } from 'express';
import * as opportunities from '../controllers/opportunities.controller.js';
import * as system from '../controllers/system.controller.js';
import { asyncHandler } from '../middleware/errors.js';
import { requireAdmin, requireApiKey } from '../middleware/auth.js';

export const apiRouter = Router();
apiRouter.use(requireApiKey);
apiRouter.get('/opportunities', asyncHandler(opportunities.list));
apiRouter.get('/opportunities/:id', asyncHandler(opportunities.get));
apiRouter.post('/opportunities', requireAdmin, asyncHandler(opportunities.create));
apiRouter.put('/opportunities/:id', requireAdmin, asyncHandler(opportunities.update));
apiRouter.delete('/opportunities/:id', requireAdmin, asyncHandler(opportunities.remove));
apiRouter.get('/stats', asyncHandler(system.stats));
apiRouter.get('/sources', asyncHandler(system.sources));
apiRouter.post('/collect', requireAdmin, asyncHandler(system.collect));
apiRouter.post('/revalidate', requireAdmin, asyncHandler(system.revalidate));
