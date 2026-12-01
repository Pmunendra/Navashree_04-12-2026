const router = require('express').Router();
const requireAdmin = require('../middleware/auth');
const ctrl = require('../controllers/packageController');

router.post('/', ctrl.createPackageBooking);
router.get('/', requireAdmin, ctrl.listPackageBookings);
router.patch('/:id/status', requireAdmin, ctrl.updateStatus);

module.exports = router;
