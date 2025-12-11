const express = require("express");
const router = express.Router();
const { generateAvailableSlots } = require("../controllers/slotGenerator");
const { getAllAppointments } = require("../controllers/appointmentController");
const {
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    getAppointmentsByDoctor,
    getAppointmentsByPatient,
    markAppointmentAsUnattended
}  = require("../controllers/appointmentController");
const { authenticateToken, authorizeRole } = require("../authMiddleware");


router.use(authenticateToken);
router.use(authorizeRole("DOCTOR", "PATIENT" , "ADMIN"));

router.put('/appointments/mark-unattended/:appointmentId', markAppointmentAsUnattended);

router.post("/book", bookAppointment);
router.put('/appointments/patient/:patientId/doctor/:doctorId', rescheduleAppointment);
router.delete('/patient/:patientId/doctor/:doctorId', cancelAppointment);
router.get('/doctor/:doctorId', getAppointmentsByDoctor);
router.get('/patient/:patientId', getAppointmentsByPatient);
router.get("/", getAllAppointments);

router.get("/appointments/:id/available-slots", async (req, res) => {
    try {
        const slots = await generateAvailableSlots(Number(req.params.id));
        res.json(slots);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
router.get("/available/:doctorId", async (req, res) => {
    const slots = await generateAvailableSlots(req.params.doctorId);
    res.json(slots);
});

module.exports = router;
