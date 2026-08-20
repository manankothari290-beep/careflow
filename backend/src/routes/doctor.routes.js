const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctor.controller');
const auth = require('../middleware/auth');

router.get('/specialties', doctorController.getSpecialties);
router.get('/', doctorController.list);
router.get('/:id', doctorController.getById);
router.get('/:id/availability', doctorController.getAvailability);

module.exports = router;
