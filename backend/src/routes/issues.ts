import express from 'express';
import { IssueController } from '../controllers/issueController';
import { authenticateToken, requireManagerOrAdmin, requireAnyRole } from '../middleware/auth';
import { validate, issueReportSchema, issueStatusSchema } from '../middleware/validation';

const router = express.Router();
const issueController = new IssueController();

// All routes require authentication
router.use(authenticateToken);

// GET /api/issues - Get all issues (with filtering)
router.get('/', requireAnyRole, issueController.getIssues);

// GET /api/issues/stats - Get issue statistics
router.get('/stats', requireAnyRole, issueController.getIssueStats);

// GET /api/issues/:id - Get specific issue
router.get('/:id', requireAnyRole, issueController.getIssue);

// POST /api/issues - Create new issue report
router.post('/', requireAnyRole, validate(issueReportSchema), issueController.createIssue);

// PUT /api/issues/:id/status - Update issue status (admin/manager only)
router.put('/:id/status', requireManagerOrAdmin, validate(issueStatusSchema), issueController.updateIssueStatus);

// GET /api/issues/:id/photos/:photoName - Serve issue photos
router.get('/:id/photos/:photoName', requireAnyRole, issueController.getIssuePhoto);

export default router;