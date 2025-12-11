
const Schedule = require("../models/Schedule");
const Appointment = require("../models/Appointment");
const moment = require("moment");

async function generateAvailableSlots(doctorId) {
    const schedule = await Schedule.findOne({ doctorId });
    if (!schedule) {
        console.log("No schedule found for this doctor");
        return []; 
    }


    const duration = schedule.duration;
    const allSlots = [];

    for (let i = 0; i < 28; i++) {
        const date = moment().add(i, "days");
        const dayOfWeek = date.day();

        const daySchedule = schedule.availableDays.find(d => d.dayOfWeek === dayOfWeek);
        if (!daySchedule) continue;

        for (const slot of daySchedule.slots) {
            const start = moment(`${date.format("YYYY-MM-DD")}T${slot.startTime}`);
            const end = moment(`${date.format("YYYY-MM-DD")}T${slot.endTime}`);

            let current = start.clone();

            while (current.add(0, "minutes").isBefore(end)) {
                const next = current.clone().add(duration, "minutes");
                if (next.isAfter(end)) break;

                const slotTime = current.format("HH:mm");
                const slotDate = date.format("YYYY-MM-DD");

                const appointment = await Appointment.findOne({
                    doctorId,
                    date: slotDate,
                    time: slotTime
                });

                let status = "available";
                if (appointment) {
                    status = appointment.status; 
                }

                allSlots.push({
                    date: slotDate,
                    time: slotTime,
                    status
                });

                current = next;
            }
        }
    }

    return allSlots;
}

module.exports = { generateAvailableSlots };
