const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema({
    doctorId: {
        type: Number, 
        required: true,
    },
    patientId: {
        type: Number, 
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    isReturningPatient: {
        type: Boolean,
        required: true,
    },
    date: {
        type: String,
        required: true,
    },
    time: {
        type: String, 
        required: true,
    },
    status: {
        type: String,
        enum: ["booked", "cancelled", "rescheduled" , "passed" , "unattended"],
        default: "booked",
    }
}, { timestamps: true });

const Appointment = mongoose.model("Appointment", appointmentSchema);

module.exports = Appointment;
