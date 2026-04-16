const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { protect } = require('../middlewares/auth.middleware');

router.post('/chat',     protect, aiController.chat);
router.post('/match',    protect, aiController.matchCaregivers);
router.post('/assess',   protect, aiController.assessNeeds);
router.post('/autofill', protect, aiController.autofillRequirements);

module.exports = router;
