const axios = require('axios');
const jwt = require('jsonwebtoken');
const domain = 'http://localhost:8888/api';
const Schedule = require("../models/Schedule");

function timeStringToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours * 60 + minutes;
}


function isOverlapping(slot1, slot2) {
    const start1 = timeStringToMinutes(slot1.start);
    const end1 = timeStringToMinutes(slot1.end);
    const start2 = timeStringToMinutes(slot2.start);
    const end2 = timeStringToMinutes(slot2.end);
    return start1 < end2 && start2 < end1;
}

function validateSchedule(availableDays, duration) {
    const errors = [];

    if (duration < 15) {
        errors.push("Consultation duration must be at least 15 minutes.");
    }

    for (const day of availableDays) {
        if (!day.slots || day.slots.length === 0) {
            errors.push(`Day ${day.dayOfWeek} must have at least one time slot.`);
            continue; 
        }

        for (const slot of day.slots) {
            const startMinutes = timeStringToMinutes(slot.startTime);
            const endMinutes = timeStringToMinutes(slot.endTime);

            if (startMinutes < 8 * 60 || endMinutes > 18 * 60) {
                errors.push(`Time slot ${slot.startTime} - ${slot.endTime} on day ${day.dayOfWeek} must be between 08:00 and 18:00.`);
            }
            if (startMinutes >= endMinutes) {
                errors.push(`Invalid time slot: start time must be before end time on day ${day.dayOfWeek}.`);
            }
        }

        for (let i = 0; i < day.slots.length; i++) {
            for (let j = i + 1; j < day.slots.length; j++) {
                if (isOverlapping(
                    { start: day.slots[i].startTime, end: day.slots[i].endTime },
                    { start: day.slots[j].startTime, end: day.slots[j].endTime }
                )) {
                    errors.push(`Overlapping time slots detected on day ${day.dayOfWeek}: ${day.slots[i].startTime}-${day.slots[i].endTime} and ${day.slots[j].startTime}-${day.slots[j].endTime}.`);
                }
            }
        }
    }

    return errors;
}

exports.addSchedule = async (req, res) => {
    try {
        const doctorId = req.params.doctorId;

        console.log(`🟡 Fetching doctor data for ID: ${doctorId}`);

        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        console.log('token...', token);
        
        if (!token) return res.status(401).json({ message: 'No token provided' });

        jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
            if (err) return res.status(403).json({ message: 'Invalid or expired token' });
            req.user = user;
        });

        const doctorResponse = await axios.get(`${domain}/doctors/${doctorId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        
        console.log(" Doctor data received");

        const { availableDays, duration } = req.body;
        const errors = validateSchedule(availableDays, duration);
        if (errors.length > 0) {
            return res.status(400).json({ message: "Validation failed", errors });
        }
        const schedule = new Schedule({
            doctorId: doctorId,
            availableDays: availableDays, 
            duration: duration 
        });

        await schedule.save();
        return res.status(201).json({ message: "schedule added successfully", schedule });
    } catch (error) {
        console.error("error adding schedule:", error.response ? error.response.data : error.message);
        return res.status(500).json({
            message: "Error adding schedule",
            error: error.response ? error.response.data : error.message
        });
    }
};

exports.getScheduleByDoctorId = async (req, res) => {
    try {
        const doctorId = parseInt(req.params.doctorId, 10);
        const schedule = await Schedule.findOne({ doctorId });

        if (!schedule) {
            return res.status(404).json({ message: "No schedule found for this doctor" });
        }

        return res.status(200).json(schedule);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error fetching schedule", error });
    }
};

exports.getAllSchedules = async (req, res) => {
    try {
        const schedules = await Schedule.find();  
        if (!schedules || schedules.length === 0) {
            return res.status(404).json({ message: "No schedules found" });
        }
        return res.status(200).json(schedules);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error fetching schedules", error });
    }
};

exports.updateSchedule = async (req, res) => {
    try {
        const doctorId = req.params.doctorId;

        const schedule = await Schedule.findOne({ doctorId });
        if (!schedule) {
            return res.status(404).json({ message: "Schedule not found for this doctor" });
        }
        const { availableDays, duration } = req.body;
        const errors = validateSchedule(availableDays, duration);
        if (errors.length > 0) {
            return res.status(400).json({ message: "Validation failed", errors });
        }
        schedule.availableDays = req.body.availableDays;  
        schedule.duration =req.body.duration;

        await schedule.save();
        return res.status(200).json({ message: "Schedule updated successfully", schedule });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error updating schedule", error });
    }
};
exports.deleteSchedule = async (req, res) => {
    try {
        const doctorId = req.params.doctorId;
        const schedule = await Schedule.findOneAndDelete({ doctorId });
        if (!schedule) {
            return res.status(404).json({ message: "Schedule not found for this doctor" });
        }

        return res.status(200).json({ message: "Schedule deleted successfully", schedule });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error deleting schedule", error });
    }
};
