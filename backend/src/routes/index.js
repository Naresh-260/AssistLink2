const express = require('express');
const router = express.Router();

router.use('/auth',      require('./auth.routes'));
router.use('/caregivers',require('./caregiver.routes'));
router.use('/bookings',  require('./booking.routes'));
router.use('/ai',        require('./ai.routes'));
router.use('/emergency', require('./emergency.routes'));
router.use('/messages',  require('./messages.routes'));

module.exports = router;