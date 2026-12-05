const express =
  require('express');

const router =
  express.Router();

const {
  register,
  verifyOtp,
  login,
  sendResetOtp,
  verifyResetOtp,
  resetPassword
} = require(
  '../controller/authcontroller'
);

// REGISTER
router.post(
  '/register',
  register
);

// VERIFY OTP REGISTER
router.post(
  '/verify-otp',
  verifyOtp
);

// LOGIN
router.post(
  '/login',
  login
);

// FORGOT PASSWORD
router.post(
  '/forgot-password',
  sendResetOtp
);

// VERIFY RESET OTP
router.post(
  '/verify-reset-otp',
  verifyResetOtp
);

// RESET PASSWORD
router.post(
  '/reset-password',
  resetPassword
);

module.exports =
<<<<<<< HEAD
  router;
=======
  router;
>>>>>>> 97f1cb41abbc808278c31a86f253c6fc25380d3f
