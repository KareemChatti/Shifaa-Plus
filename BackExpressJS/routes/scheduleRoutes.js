const express = require("express");
const {
  deleteSchedule,
  updateSchedule,
  getAllSchedules,
  addSchedule,
  getScheduleByDoctorId
} = require("../controllers/scheduleController");

const { authenticateToken, authorizeRole } = require("../authMiddleware");

const router = express.Router();
router.post(
  "/schedule/:doctorId",
  authenticateToken,
  authorizeRole("DOCTOR"),
  addSchedule
); 

router.get(
  "/schedule/:doctorId",
  authenticateToken,
  authorizeRole("PATIENT", "DOCTOR"), 
  getScheduleByDoctorId
);

router.get(
  "/schedules",
  authenticateToken,
  authorizeRole("PATIENT", "DOCTOR"), 
  getAllSchedules
);

router.put(
  "/schedule/:doctorId",
  authenticateToken,
  authorizeRole("DOCTOR"),
  updateSchedule
);

router.delete(
  "/schedule/:doctorId",
  authenticateToken,
  authorizeRole("DOCTOR"),
  deleteSchedule
);

module.exports = router;
