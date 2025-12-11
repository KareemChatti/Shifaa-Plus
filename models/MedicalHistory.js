const mongoose = require("mongoose");

const medicalHistorySchema = new mongoose.Schema({
    appointmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Appointment",
        required: true,
        unique: true, 
    },
    patientId: {
        type: Number,
        required: true,
    },
    doctorId: {
        type: Number, 
        required: true,
    },
    note: {
        type: String,
        required: true,
    },
    date: {
        type: String, 
        required: true,
    },
    time: {
        type: String,
        required: true,
    }
}, { timestamps: true });

const MedicalHistory = mongoose.model("MedicalHistory", medicalHistorySchema);

module.exports = MedicalHistory;
