const mongoose = require("mongoose");

const scheduleSchema = new mongoose.Schema({
    doctorId: {
        type: Number, 
        required: true
    },
    availableDays: [
        {
            dayOfWeek: {
                type: Number, 
                required: true
            },
            slots: [
                {
                    startTime: {
                        type: String, 
                        required: true
                    },
                    endTime: {
                        type: String,
                        required: true
                    }
                }
            ]
        }
    ],
    duration: {
        type: Number, 
        required: true
    }
}, { timestamps: true });

const Schedule = mongoose.model("Schedule", scheduleSchema);
module.exports = Schedule;
