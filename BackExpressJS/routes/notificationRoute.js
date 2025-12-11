
const express = require("express");
const router = express.Router();
const Notification = require("../models/notification");
const { authenticateToken, authorizeRole } = require("../authMiddleware");

router.use(authenticateToken);
router.use(authorizeRole("DOCTOR"));


router.get("/:doctorId/unread", async (req, res) => {
    try {
        const doctorId = req.params.doctorId;
        const notifications = await Notification.find({
            doctorId,
            status: "unread",
        }).sort({ date: -1 });

        return res.status(200).json({ notifications });
    } catch (error) {
        console.error("Error fetching unread notifications:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/:doctorId/all", async (req, res) => {
    try {
        const doctorId = req.params.doctorId;
        const notifications = await Notification.find({ doctorId }).sort({ date: -1 });
        res.json({ notifications });
    } catch (err) {
        console.error("Error fetching notifications:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.put("/mark-all-read/:doctorId", async (req, res) => {
    try {
        const doctorId = req.params.doctorId;
        await Notification.updateMany(
            { doctorId: doctorId, status: "unread" },
            { $set: { status: "read" } }
        );
        return res.status(200).json({ message: "All notifications marked as read" });
    } catch (error) {
        console.error("Error marking notifications as read:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});


router.put("/:id/sent", async (req, res) => {
    try {
        const notificationId = req.params.id;
        await Notification.updateOne(
            { _id: notificationId },
            { $set: { isSent: true } }
        );

        return res.status(200).json({ message: "Notification marked as sent" });
    } catch (error) {
        console.error("Error marking notification as sent:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;
