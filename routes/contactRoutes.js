const router = require('express').Router();
const requireAdmin = require('../middleware/auth');
const ctrl = require('../controllers/contactController');

router.post('/', ctrl.createContactMessage);
router.get('/', requireAdmin, ctrl.listContactMessages);
router.patch('/:id/status', requireAdmin, ctrl.updateStatus);

module.exports = router;
