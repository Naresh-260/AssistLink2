const express    = require('express');
const router     = express.Router();
const { protect } = require('../middlewares/auth.middleware');
const {
  createBooking,
  getMyBookings,
  getMyBookingsAsCaregiver,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  updateBookingLocation,
} = require('../controllers/booking.controller');

router.post('/',              protect, createBooking);
router.get('/my',             protect, getMyBookings);
router.get('/caregiver',      protect, getMyBookingsAsCaregiver);
router.get('/:id',            protect, getBookingById);
router.patch('/:id/status',   protect, updateBookingStatus);
router.patch('/:id/location', protect, updateBookingLocation);
router.delete('/:id',         protect, cancelBooking);

module.exports = router;