const express = require('express');
const router = express.Router();
const emergencyController = require('../controllers/emergency.controller');
const { protect } = require('../middlewares/auth.middleware');

router.post('/',         protect, emergencyController.triggerSOS);
router.get('/my',        protect, emergencyController.getMyAlerts);
router.patch('/:id/resolve', protect, emergencyController.resolveAlert);

module.exports = router;
