const express = require('express');
const requireAuth = require('../middleware/auth');
const {
  createReading,
  listReadings,
  getReading,
  updateReading,
  deleteReading,
} = require('../controllers/readingsController');

const router = express.Router();

router.use(requireAuth); // every readings route requires login

router.post('/', createReading);
router.get('/', listReadings);
router.get('/:id', getReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;