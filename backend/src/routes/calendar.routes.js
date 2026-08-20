const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendar.controller');
const auth = require('../middleware/auth');

router.post('/connect', auth, calendarController.connect);
router.get('/callback', calendarController.callback);

module.exports = router;
