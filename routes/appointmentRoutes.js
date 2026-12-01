const router = require('express').Router();
const requireAdmin = require('../middleware/auth');
const ctrl = require('../controllers/appointmentController');

router.post('/', ctrl.createAppointment);              // public — website form
router.get('/', requireAdmin, ctrl.listAppointments);   // admin panel
router.patch('/:id/status', requireAdmin, ctrl.updateStatus); // admin panel

module.exports = router;
