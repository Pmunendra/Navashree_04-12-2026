const router = require('express').Router();
const requireAdmin = require('../middleware/auth');
const ctrl = require('../controllers/careerController');

router.post('/', ctrl.createApplication);
router.get('/', requireAdmin, ctrl.listApplications);
router.patch('/:id/status', requireAdmin, ctrl.updateStatus);

module.exports = router;
