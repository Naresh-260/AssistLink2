const express = require('express');
const router = express.Router();
const caregiverController = require('../controllers/caregiver.controller');
const { protect } = require('../middlewares/auth.middleware');

router.get('/',     protect, caregiverController.getAllCaregivers);
router.get('/:id',  protect, caregiverController.getCaregiverById);
router.post('/',    protect, caregiverController.createCaregiverProfile);
router.put('/:id',  protect, caregiverController.updateCaregiverProfile);

module.exports = router;
