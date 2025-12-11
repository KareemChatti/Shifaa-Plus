const express = require("express");
const router = express.Router();
const {
    addMedicalHistory,
    getMedicalHistoryForPatient,
    getMedicalHistoryForDoctor,
    getAllMedicalHistoriesForPatient,
    getPassedAppointmentsBetweenDoctorAndPatient,
    getPassedAppointmentsWithoutNote
} = require("../controllers/medicalHistoryController");
const { authenticateToken, authorizeRole } = require("../authMiddleware");

// All routes require authentication and both DOCTOR and PATIENT roles
router.use(authenticateToken);
router.use(authorizeRole("DOCTOR", "PATIENT"));

router.post("/note", addMedicalHistory);
router.get("/patient/:patientId/appointment/:appointmentId", getMedicalHistoryForPatient);
router.get("/doctor/:doctorId", getMedicalHistoryForDoctor);
router.get("/all/patient/:patientId", getAllMedicalHistoriesForPatient);
router.get("/appointments/passed/:doctorId/:patientId", getPassedAppointmentsBetweenDoctorAndPatient);
router.get("/appointments/passed-without-note/:doctorId", getPassedAppointmentsWithoutNote);

module.exports = router;
