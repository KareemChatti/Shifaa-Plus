const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    doctorId: {
        type: Number, // Same type as in the Doctor table (MySQL)
        required: true,
    },
    appointmentId: {
        type: mongoose.Schema.Types.ObjectId, // Use the appointment ID for uniqueness
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    status: {
        type: String, // "unread", "read"
        default: "unread",
    },
    date: {
        type: Date,
        default: Date.now,
    },
    isSent: {
        type: Boolean,
        default: false,
    },
});

notificationSchema.index({ appointmentId: 1 }, { unique: true });

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
