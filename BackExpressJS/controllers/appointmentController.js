const Appointment = require("../models/Appointment");
const Schedule = require('../models/Schedule');
const jwt = require('jsonwebtoken');
const moment = require("moment");
const cron = require('node-cron');
const domain = 'http://localhost:8888/api';





const generateSystemToken = () => {
    const payload = {
        sub: 'system', 
        role: 'SYSTEM',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) 
    
    };

    return jwt.sign(payload, process.env.JWT_SECRET); 
};

async function bookAppointment(req, res) {
    try {
        const { doctorId, patientId, description, isReturningPatient, date, time } = req.body;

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
        if (!doctorResponse.data) {
            return res.status(404).json({ message: "Doctor not found." });
        }
        const patientResponse = await axios.get(`${domain}/patients/${patientId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        if (!patientResponse.data) {
            return res.status(404).json({ message: "Patient not found." });
        }

        const existingAppointmentAtSameTime = await Appointment.findOne({
            patientId,
            date,
            time,
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (existingAppointmentAtSameTime) {
            return res.status(400).json({
                message: "You already have an appointment at this time with another doctor."
            });
        }
        const activeAppointmentWithSameDoctor = await Appointment.findOne({
            patientId,
            doctorId,
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (activeAppointmentWithSameDoctor) {
            return res.status(400).json({
                message: "You already have an active appointment with this doctor. You can book another one once this one is completed."
            });
        }


        const schedule = await Schedule.findOne({ doctorId });

        if (!schedule) {
            return res.status(404).json({ message: "Doctor's schedule not found." });
        }

        const appointmentDate = moment(`${date} ${time}`, "YYYY-MM-DD HH:mm");

        const dayOfWeek = appointmentDate.day();
        const daySchedule = schedule.availableDays.find(d => d.dayOfWeek === dayOfWeek);

        if (!daySchedule) {
            return res.status(400).json({
                message: `Doctor is not available on this day (requested: ${appointmentDate.format("dddd")}).`
            });
        }

        const isWithinWorkingHours = daySchedule.slots.some(slot => {
            const slotStart = moment(`${date} ${slot.startTime}`, "YYYY-MM-DD HH:mm");
            const slotEnd = moment(`${date} ${slot.endTime}`, "YYYY-MM-DD HH:mm");
            return appointmentDate.isBetween(slotStart, slotEnd, null, '[)');
        });

        if (!isWithinWorkingHours) {
            return res.status(400).json({
                message: "Requested appointment time is outside of the doctor's working hours."
            });
        }

        const isTimeSlotBooked = await Appointment.exists({
            doctorId,
            date,
            time,
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (isTimeSlotBooked) {
            return res.status(400).json({
                message: "This time slot is already booked for this doctor."
            });
        }
        const appointment = new Appointment({
            doctorId,
            patientId,
            description,
            isReturningPatient,
            date,
            time,
            status: "booked"
        });

        await appointment.save();
        const doctorPhone = formatPhoneNumber(doctorResponse.data.phoneNumber);
        const patientPhone = formatPhoneNumber(patientResponse.data.phoneNumber);

        const doctorMessage = `Dear Dr. ${doctorResponse.data.firstName}, your appointment with Patient ${patientResponse.data.firstName} ${patientResponse.data.lastName} is booked for ${date} at ${time}.`;
        const patientMessage = `Dear ${patientResponse.data.firstName} ${patientResponse.data.lastName}, your appointment with Dr. ${doctorResponse.data.firstName} ${doctorResponse.data.lastName} is successfully booked for ${date} at ${time}.`;
 

         if (!doctorPhone || !patientPhone) {
             return res.status(400).json({ message: "Phone number missing for doctor or patient." });
         }
 
         await sendSMS(doctorPhone, doctorMessage);
         await sendSMS(patientPhone, patientMessage);

        return res.status(201).json({ message: "Appointment booked successfully!", appointment });

    } catch (error) {
        console.error("Error booking appointment:", error);
        return res.status(500).json({ message: error.message || "Internal Server Error" });
    }
}


const rescheduleAppointment = async (req, res) => {
    const { patientId, doctorId } = req.params;
    const { newDate, newTime } = req.body;

    try {
        const appointment = await Appointment.findOne({
            patientId,
            doctorId,
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (!appointment) {
            return res.status(404).json({ message: "No active appointment found for this patient with this doctor" });
        }

        const isTimeSlotBooked = await Appointment.exists({
            doctorId,
            date: newDate,
            time: newTime,
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (isTimeSlotBooked) {
            return res.status(400).json({
                message: "This time slot is already booked for this doctor."
            });
        }
        const conflictingAppointment = await Appointment.findOne({
            patientId,
            date: newDate,
            time: newTime,
            doctorId: { $ne: doctorId },
            status: { $in: ['booked', 'rescheduled'] }
        });

        if (conflictingAppointment) {
            return res.status(400).json({
                message: "You already have an appointment at this time with another doctor. Please choose a different time."
            });
        }


        appointment.date = newDate || appointment.date;
        appointment.time = newTime || appointment.time;
        appointment.status = 'rescheduled';

        await appointment.save();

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
        if (!doctorResponse.data) {
            return res.status(404).json({ message: "Doctor not found." });
        }
        const patientResponse = await axios.get(`${domain}/patients/${patientId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        if (!patientResponse.data) {
            return res.status(404).json({ message: "Patient not found." });
        }
    
       const doctorPhone = formatPhoneNumber(doctorResponse.data.phoneNumber);
        const patientPhone = formatPhoneNumber(patientResponse.data.phoneNumber);
          const doctorMessage = `Dear Dr. ${doctorResponse.data.firstName}, your appointment with Patient ${patientResponse.data.firstName} ${patientResponse.data.lastName} has been rescheduled to ${newDate} at ${newTime}.`;
        const patientMessage = `Dear ${patientResponse.data.firstName} ${patientResponse.data.lastName}, your appointment with Dr. ${doctorResponse.data.lastName}${doctorResponse.data.firstName} has been rescheduled to ${newDate} at ${newTime}.`;
       
          await sendSMS(doctorPhone, doctorMessage);
          await sendSMS(patientPhone, patientMessage);
     

        return res.status(200).json({
            message: 'Appointment rescheduled successfully!',
            appointment
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Error rescheduling appointment' });
    }
};


const cancelAppointment = async (req, res) => {
    const { patientId, doctorId } = req.params;

    try {
        const appointment = await Appointment.findOne({
            patientId,
            doctorId,
            status: { $ne: 'passed' }
        });

        if (!appointment) {
            return res.status(404).json({ message: "No active appointment found for this patient with this doctor" });
        }

        await Appointment.findByIdAndDelete(appointment._id);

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
        if (!doctorResponse.data) {
            return res.status(404).json({ message: "Doctor not found." });
        }

        console.log(`fetching patient data for ID: ${patientId}`);
        const patientResponse = await axios.get(`${domain}/patients/${patientId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        if (!patientResponse.data) {
            return res.status(404).json({ message: "Patient not found." });
        }

       const doctorPhone = formatPhoneNumber(doctorResponse.data.phoneNumber); 
        const patientPhone = formatPhoneNumber(patientResponse.data.phoneNumber);
        const doctorMessage = `Dear Dr. ${doctorResponse.data.firstName}, your appointment with Patient ${patientResponse.data.firstName} ${patientResponse.data.lastName} is cancelled.`;
        const patientMessage = `Dear ${patientResponse.data.firstName} ${patientResponse.data.lastName}, your appointment with Dr. ${doctorResponse.data.lastName} ${doctorResponse.data.firstName} is cancelled`;

        await sendSMS(doctorPhone, doctorMessage);
        await sendSMS(patientPhone, patientMessage);
      

        return res.status(200).json({
            message: 'Appointment canceled successfully!',
            appointment
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Error canceling appointment' });
    }
};

const getAppointmentsByDoctor = async (req, res) => {
    const { doctorId } = req.params;
    try {
        const appointments = await Appointment.find({ doctorId });
        res.status(200).json(appointments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
const getAppointmentsByPatient = async (req, res) => {
    const { patientId } = req.params;
    try {
        const appointments = await Appointment.find({ patientId });
        res.status(200).json(appointments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
const getAllAppointments = async (req, res) => {
    try {
        console.log('fetching all appointments...');
        const { status } = req.query;
        const query = status ? { status } : {};

        const appointments = await Appointment.find(query)
            .sort({ date: 1, time: 1 })
            .lean();

        console.log(`found ${appointments.length} appointments`);
        const transformedAppointments = appointments.map(app => ({
            _id: app._id,
            doctorId: app.doctorId,
            patientId: app.patientId,
            description: app.description,
            isReturningPatient: app.isReturningPatient,
            date: app.date,
            time: app.time,
            status: app.status,
            createdAt: app.createdAt,
            updatedAt: app.updatedAt
        }));

        res.status(200).json(transformedAppointments);

    } catch (error) {
        console.error('error fetching appointments:', error);
        res.status(500).json({
            message: error.message || 'Failed to fetch appointments',
            error: error.toString()
        });
    }
};
const markAppointmentAsUnattended = async (req, res) => {
    const { appointmentId } = req.params;

    try {
        const appointment = await Appointment.findById(appointmentId);

        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" });
        }

        appointment.status = 'unattended';
        await appointment.save();



        return res.status(200).json({
            message: "Appointment marked as unattended successfully",
            appointment
        });
    } catch (error) {
        console.error("Error marking appointment as unattended:", error);
        return res.status(500).json({ message: error.message || "Internal Server Error" });
    }
};

module.exports = {
    rescheduleAppointment,
    cancelAppointment,
    bookAppointment,
    getAppointmentsByDoctor,
    getAppointmentsByPatient,
    getAllAppointments,
    markAppointmentAsUnattended
};





const twilio = require('twilio');

const accountSid = 'AC3e2f0cd16fb98cfb8a361ea54f186217';
const authToken = '2c336ef85e33d78211e891e16e78b65a';
const client = new twilio(accountSid, authToken);

const sendSMS = (to, body) => {
    return client.messages.create({
        body,
        from: '+12315254077',
        to
    });
};
const formatPhoneNumber = (phoneNumber) => {
    if (!phoneNumber.startsWith('+')) {
        phoneNumber = '+216' + phoneNumber;
    }
    return phoneNumber;
};
const sendReminderSMS = async (patientPhone, doctorName, appointmentDate, appointmentTime) => {
    const message = `Reminder: Your appointment with Dr. ${doctorName} is scheduled for ${appointmentDate} at ${appointmentTime}. Please be on time.`;
    try {
        const sms = await sendSMS(patientPhone, message);
        console.log('sent:', sms.sid);
    } catch (err) {
        console.error('error sendin message:', err.message);
    }
};

const moment1 = require('moment-timezone');
const { default: axios } = require("axios");
const TIMEZONE = 'Africa/Tunis';
cron.schedule('* * * * *', async () => {
    console.log('checking upcoming appointments');

    const now = moment1().tz(TIMEZONE);
    const start = now.clone().add(24, 'hours');
    const end = now.clone().add(25, 'hours');



    try {
        const appointments = await Appointment.find({
            status: { $in: ['booked', 'rescheduled'] }
        });

        const filteredAppointments = appointments.filter(app => {
            const appointmentDateTime = moment.tz(`${app.date} ${app.time}`, 'YYYY-MM-DD HH:mm', TIMEZONE);
            console.log('time:', appointmentDateTime.format());
            return appointmentDateTime.isBetween(start, end);
        });

        console.log('appointments found:', filteredAppointments.length);

        for (const appointment of filteredAppointments) {
            const systemToken = generateSystemToken();
           const doctorId = appointment.doctorId.toString();
              const patientId = appointment.patientId.toString();
                                        const patientResponse = await axios.get(`${domain}/patients/${patientId}`, {
                                            headers: {
                                                'Authorization': `Bearer ${systemToken}`,
                                                'Content-Type': 'application/json',
                                                'Accept': 'application/json'
                                            },
                                            timeout: 10000 
                                        });
           
            const doctorResponse = await axios.get(`${domain}/doctors/${doctorId}`, {
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                timeout: 10000
            });
       
            const patientPhone = formatPhoneNumber(patientResponse.data.phoneNumber);

            await sendReminderSMS(
                patientPhone,
                 doctorResponse.data.firstName,
                appointment.date,
                appointment.time
            );
            console.log('SMS sent to', patientPhone);
        }

    
    } catch (err) {
        console.error(' error in reminder', err.message);
    }
});


cron.schedule('* * * * *', async () => {
    try {
        console.log('checking for past appointments ');

        const appointments = await Appointment.find({
            status: { $in: ['booked', 'rescheduled'] }
        });

        appointments.forEach(async (appointment) => {
            const appointmentDateTime = moment(`${appointment.date} ${appointment.time}`, "YYYY-MM-DD HH:mm");
            const currentDateTime = moment();
            if (appointmentDateTime.isBefore(currentDateTime)) {
                appointment.status = 'passed';
                await appointment.save();
            }
        });

    } catch (error) {
        console.error(" error updating appointment status:", error);
    }
});