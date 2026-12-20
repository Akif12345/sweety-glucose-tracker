const express = require('express');
const requireAuth = require('../middleware/auth');
const {
  dailyReport,
  monthToDateReport,
  monthlyReport,
} = require('../controllers/reportsController');

const router = express.Router();

router.use(requireAuth);

router.get('/daily', dailyReport);
router.get('/month-to-date', monthToDateReport);
router.get('/monthly', monthlyReport);

module.exports = router;