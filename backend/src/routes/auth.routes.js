const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post('/register', validate(['email', 'password', 'name']), authController.register);
router.post('/login', validate(['email', 'password']), authController.login);
router.post('/refresh', validate(['refreshToken']), authController.refresh);
router.get('/me', auth, authController.me);

module.exports = router;
