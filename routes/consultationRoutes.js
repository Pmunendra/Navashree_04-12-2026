const router = require('express').Router();
const requireAdmin = require('../middleware/auth');
const ctrl = require('../controllers/consultationController');

router.post('/', ctrl.createConsultation);
router.get('/', requireAdmin, ctrl.listConsultations);
router.patch('/:id/status', requireAdmin, ctrl.updateStatus);

module.exports = router;
