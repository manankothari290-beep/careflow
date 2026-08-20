const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointment.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const validate = require('../middleware/validate');

// Patient booking flow
router.post('/hold', auth, roleGuard('PATIENT'), validate(['doctorId', 'startTime']), appointmentController.holdSlot);
router.post('/:id/confirm', auth, roleGuard('PATIENT'), appointmentController.confirm);
router.post('/', auth, roleGuard('PATIENT'), validate(['appointmentId']), appointmentController.confirm);

// Symptoms & summaries
router.post('/:id/symptoms', auth, roleGuard('PATIENT'), validate(['description']), appointmentController.submitSymptoms);
router.get('/:id/previsit-summary', auth, appointmentController.getPreVisitSummary);
router.get('/:id/postvisit-summary', auth, appointmentController.getPostVisitSummary);

// Consultation (doctor only)
router.post('/:id/consultation', auth, roleGuard('DOCTOR'), validate(['notes']), appointmentController.submitConsultation);

// General
router.get('/today', auth, roleGuard('DOCTOR'), appointmentController.getToday);
router.get('/', auth, appointmentController.list);
router.get('/:id', auth, appointmentController.getById);
router.post('/:id/cancel', auth, appointmentController.cancel);
router.patch('/:id/reschedule', auth, roleGuard('PATIENT'), validate(['newStartTime']), appointmentController.reschedule);

module.exports = router;
