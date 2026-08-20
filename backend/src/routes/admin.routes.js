const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const validate = require('../middleware/validate');

router.use(auth, roleGuard('ADMIN'));

router.get('/dashboard', adminController.getDashboard);
router.get('/doctors', adminController.listDoctors);
router.post('/doctors', validate(['email', 'password', 'name', 'specialtyId']), adminController.createDoctor);
router.patch('/doctors/:id', adminController.updateDoctor);
router.get('/doctors/:id/leaves', adminController.getDoctorLeaves);
router.post('/doctors/:id/leave', validate(['date']), adminController.markLeave);
router.get('/appointments', adminController.listAppointments);

module.exports = router;
