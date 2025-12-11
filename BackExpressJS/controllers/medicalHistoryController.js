const Appointment = require("../models/Appointment");
const MedicalHistory = require("../models/MedicalHistory");
const mongoose = require('mongoose');
const moment = require('moment');
const Notification = require('../models/notification');
const { emitNotificationToDoctor } = require('../socket');
const cron = require('node-cron');
const axios = require('axios');
const jwt = require('jsonwebtoken');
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





const getPassedAppointmentsWithoutNote = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const doctorIdNum = Number(doctorId);
        const passedAppointments = await Appointment.find({
            doctorId: doctorIdNum,
            status: "passed"
        });
        const appointmentsWithoutNote = [];
        for (let appointment of passedAppointments) {
            const hasNote = await MedicalHistory.findOne({ appointmentId: appointment._id });
            if (!hasNote) {
                appointmentsWithoutNote.push(appointment);
            }
        }
        return res.status(200).json({
            message: "Passed appointments without note found",
            appointments: appointmentsWithoutNote
        });
    } catch (error) {
        console.error("Error fetching appointments without note:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const checkAppointmentsWithoutNotes = async () => {
    try {
        const passedAppointments = await Appointment.find({ status: "passed" });

        await Promise.all(passedAppointments.map(async (appointment) => {
            const hasNote = await MedicalHistory.findOne({ appointmentId: appointment._id });

            if (!hasNote) {
                const appointmentDateTime = moment(`${appointment.date} ${appointment.time}`, "YYYY-MM-DD HH:mm");
                const currentTime = moment();
                if (currentTime.diff(appointmentDateTime, 'hours') > 24) {
                    const existingNotification = await Notification.findOne({
                        appointmentId: appointment._id
                    });

                    if (!existingNotification) {
                        const systemToken = generateSystemToken();

                        console.log('Generated system token for patient fetch');

                        try {
                            const patientId = appointment.patientId.toString();
                            const patientResponse = await axios.get(`${domain}/patients/${patientId}`, {
                                headers: {
                                    'Authorization': `Bearer ${systemToken}`,
                                    'Content-Type': 'application/json',
                                    'Accept': 'application/json'
                                },
                                timeout: 10000 
                            });
                            let patientName = 'Unknown Patient';
                            if (patientResponse.data && patientResponse.data.lastName && patientResponse.data.firstName) {
                                patientName = `${patientResponse.data.firstName} ${patientResponse.data.lastName}`;
                            }

                            const newNotification = new Notification({
                                doctorId: appointment.doctorId,
                                appointmentId: appointment._id,
                                message: `You have a passed appointment without a note for patient "${patientName}". Please add it.`,
                                status: "unread",
                                date: new Date()
                            });

                            await newNotification.save();

                            emitNotificationToDoctor({
                                doctorId: appointment.doctorId,
                                message: newNotification.message,
                                appointmentId: appointment._id,
                                status: newNotification.status,
                                date: newNotification.date
                            });

                            console.log(`notification created for doctor ${appointment.doctorId} to ${patientName}`);

                        } catch (error) {
                            console.error('error fetching patient');


                            const fallbackNotification = new Notification({
                                doctorId: appointment.doctorId,
                                appointmentId: appointment._id,
                                message: `You have a passed appointment without a note. Please add it.`,
                                status: "unread",
                                date: new Date()
                            });

                            await fallbackNotification.save();
                            emitNotificationToDoctor({
                                doctorId: appointment.doctorId,
                                message: fallbackNotification.message,
                                appointmentId: appointment._id,
                                status: fallbackNotification.status,
                                date: fallbackNotification.date
                            });
                        }
                    }
                }
            }
        }));

        console.log("notifications checked");
    } catch (error) {
        console.error("error:", error);
    }
};


cron.schedule('* * * * *', checkAppointmentsWithoutNotes);

const addMedicalHistory = async (req, res) => {
    try {
        const { appointmentId, note, doctorId } = req.body;
        const doctorIdNum = Number(doctorId);

        if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
            return res.status(400).json({ message: "Invalid appointmentId format" });
        }

        const appointmentObjectId = new mongoose.Types.ObjectId(appointmentId);

        const appointment = await Appointment.findById(appointmentObjectId);
        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" });
        }

        if (appointment.status !== "passed") {
            return res.status(400).json({ message: "Cannot add a note unless appointment status is 'passed'" });
        }

        if (appointment.doctorId !== doctorIdNum) {
            return res.status(403).json({ message: "Doctor is not authorized to add a note to this appointment" });
        }

        const existingHistory = await MedicalHistory.findOne({ appointmentId: appointmentObjectId });
        if (existingHistory) {
            return res.status(409).json({ message: "Medical history already exists for this appointment" });
        }

        const newHistory = new MedicalHistory({
            doctorId: appointment.doctorId,
            patientId: appointment.patientId,
            appointmentId: appointmentObjectId,
            date: appointment.date,
            time: appointment.time,
            note,
        });

        await newHistory.save();
     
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

     
        const patientResponse = await axios.get(`${domain}/patients/${appointment.patientId}`, {
                 headers: {
                     Authorization: `Bearer ${token}`
                 }
             });
             if (!patientResponse.data) {
                 return res.status(404).json({ message: "Patient not found." });
             }

        
       const patientPhone = formatPhoneNumber(patientResponse.data.phoneNumber);
       const smsMessage = `📝 Hello, your doctor has added a medical note for your appointment on ${appointment.date} at ${appointment.time}. Please check your medical history.`;
       await sendSMS(patientPhone, smsMessage);
        return res.status(201).json({ message: "Medical history created", medicalHistory: newHistory });

    } catch (error) {
        console.error("Error adding medical history:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const twilio = require('twilio');

const accountSid = 'ACe9bbd21926ca42a0fcada57655b7cf22';
const authToken = '935b46d8c9142925a8dbad57f1a65377';
const client = new twilio(accountSid, authToken);
const sendSMS = (to, body) => {
    return client.messages.create({
        body,
        from: '+13139469182',
        to
    });
};
const formatPhoneNumber = (phoneNumber) => {
    if (!phoneNumber.startsWith('+')) {
        phoneNumber = '+216' + phoneNumber;
    }
    return phoneNumber;
};
const getMedicalHistoryForPatient = async (req, res) => {
    try {
        const { appointmentId, patientId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
            return res.status(400).json({ message: "Invalid appointmentId format" });
        }
        const appointmentObjectId = new mongoose.Types.ObjectId(appointmentId);
        const patientIdNum = Number(patientId);

        const medicalHistory = await MedicalHistory.findOne({
            appointmentId: appointmentObjectId,
            patientId: patientIdNum
        });
        if (!medicalHistory) {
            return res.status(404).json({ message: "No medical history found for this appointment and patient" });
        }
        return res.status(200).json({ message: "Medical history found", medicalHistory });
    } catch (error) {
        console.error("Error retrieving medical history for patient:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const getMedicalHistoryForDoctor = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const doctorIdNum = Number(doctorId);
        const medicalHistories = await MedicalHistory.find({ doctorId: doctorIdNum });
        if (medicalHistories.length === 0) {
            return res.status(404).json({ message: "No medical history found for this doctor" });
        }
        return res.status(200).json({ message: "Medical histories found", medicalHistories });
    } catch (error) {
        console.error("Error retrieving medical history for doctor:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
const getAllMedicalHistoriesForPatient = async (req, res) => {
    try {
        const { patientId } = req.params;
        const patientIdNum = Number(patientId);
        const histories = await MedicalHistory.find({ patientId: patientIdNum });
        if (histories.length === 0) {
            return res.status(404).json({ message: "No medical history found for this patient" });
        }
        return res.status(200).json({ message: "Medical history list found", histories });
    } catch (error) {
        console.error("Error fetching all medical histories for patient:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
const getPassedAppointmentsBetweenDoctorAndPatient = async (req, res) => {
    try {
        const { doctorId, patientId } = req.params;
        const doctorIdNum = Number(doctorId);
        const patientIdNum = Number(patientId);

        const appointments = await Appointment.find({
            doctorId: doctorIdNum,
            patientId: patientIdNum,
            status: "passed"
        });
        return res.status(200).json({ message: "Passed appointments found", appointments });
    } catch (error) {
        console.error("Error fetching passed appointments:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = {
    addMedicalHistory,
    getMedicalHistoryForDoctor,
    getMedicalHistoryForPatient,
    getAllMedicalHistoriesForPatient,
    getPassedAppointmentsBetweenDoctorAndPatient,
    getPassedAppointmentsWithoutNote
};