import 'dart:convert';
import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:intl/intl.dart'; 
import '../services/patient-service.dart';
import '../services/doctor-service.dart';
import '../services/appointment-service.dart';
import '../models/doctor.dart';
import '../models/patient.dart';
import '../models/appointment.dart';
import '../utils/authenticated_http_client.dart';

class PatientDoctorProfilePage extends StatefulWidget {
  final int patientId;
  final int doctorId;

  const PatientDoctorProfilePage({
    required this.patientId,
    required this.doctorId,
    Key? key,
  }) : super(key: key);

  @override
  _PatientDoctorProfilePageState createState() =>
      _PatientDoctorProfilePageState();
}

class _PatientDoctorProfilePageState extends State<PatientDoctorProfilePage> {
  late AppointmentService appointmentService;
  late PatientService patientService;
  late Map<String, dynamic>? patient;
  late Doctor doctor;
  late String profileImageUrl;
  bool isModalOpen = false;
  int selectedRating = 0;
  String feedback = '';
  bool showFeedbackBox = false;
  bool isReturningPatient = false;
  bool canRate = false;
  bool isModalVisible = false;
  bool isRescheduleModalVisible = false;
  late List<String> availableSlots;
  late List<String> availableDates;
  late Map<String, List<AvailableSlot>> slotsByDay;
  late AvailableSlot? selectedSlot;
  late String description;
  late String nearestAvailableDate;
  late Appointment? currentAppointment;

  @override
  void initState() {
    super.initState();
    appointmentService = AppointmentService();
    patientService = PatientService();
    description = '';
    availableSlots = [];
    availableDates = [];
    slotsByDay = {};
    selectedSlot = null;
    currentAppointment = null;
    fetchDoctorData();
    fetchPatientDetails();
    fetchAvailableSlots();
    fetchPatientAppointments();
  }

  fetchPatientDetails() async {
    patient = await PatientService.getPatientProfile(widget.patientId);
  }

  Future<void> fetchDoctorData() async {
    final response = await AuthenticatedHttpClient.get(
      Uri.parse('http://10.0.2.2:8888/api/doctors/${widget.doctorId}')
    );

    if (response.statusCode == 200) {
      final doctorData = json.decode(response.body);
      setState(() {
        doctor = Doctor.fromJson(doctorData);
      });
    } else {
      throw Exception('Failed to load doctor data');
    }
  }

  fetchAvailableSlots() async {
    List<AvailableSlot> slots =
        await appointmentService.getAvailableSlots(widget.doctorId);
    groupSlotsByDate(slots);
    setNearestAvailableDate(slots);
  }

  fetchPatientAppointments() async {
    try {
      List<Appointment> appointments =
          await appointmentService.getAppointmentsForPatient(widget.patientId);
      currentAppointment = appointments.firstWhere(
        (appointment) =>
            appointment.doctorId == widget.doctorId &&
            (appointment.status == AppointmentStatus.booked ||
                appointment.status == AppointmentStatus.rescheduled),
        orElse: () => null as Appointment,
      );
      if (currentAppointment != null) {
      }
    } catch (e) {
      currentAppointment = null;
    }
  }

  groupSlotsByDate(List<AvailableSlot> slots) {
    slotsByDay.clear();
    final tomorrow = DateTime.now().add(Duration(days: 1));
    final tomorrowStr = DateFormat('yyyy-MM-dd').format(tomorrow);
    final filteredSlots = slots.where((slot) {
      final slotDate = DateTime.parse(slot.date);
      return slotDate.isAfter(DateTime.now()) ||
          (slotDate.year == tomorrow.year &&
              slotDate.month == tomorrow.month &&
              slotDate.day == tomorrow.day);
    }).toList();


    for (var slot in filteredSlots) {
      if (slotsByDay[slot.date] == null) {
        slotsByDay[slot.date] = [];
      }
      slotsByDay[slot.date]!.add(slot);
    }
    availableDates = slotsByDay.keys.toList()
      ..sort((a, b) => DateTime.parse(a).compareTo(DateTime.parse(b)));
  }

  setNearestAvailableDate(List<AvailableSlot> slots) {
    if (slots.isEmpty) {
      setState(() {
        nearestAvailableDate = 'No available dates in the next 4 weeks.';
        availableSlots = [];
      });
      return;
    }

    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final filteredSlots = slots.where((slot) => slot.date != today).toList();

    final sortedSlots = filteredSlots
      ..sort((a, b) => DateTime.parse('${a.date}T${a.time}')
          .compareTo(DateTime.parse('${b.date}T${b.time}')));
    final nearestSlot = sortedSlots.isNotEmpty ? sortedSlots.first : null;

    if (nearestSlot != null) {
      setState(() {
        nearestAvailableDate = DateFormat('EEEE, MMMM d, yyyy')
            .format(DateTime.parse(nearestSlot.date));
        availableSlots = sortedSlots
            .where((slot) => slot.date == nearestSlot.date)
            .map((slot) => slot.time)
            .toList();
      });
    }
  }

  void showConfirmationDialog(AvailableSlot slot) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Text('Confirm Appointment'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Appointment Details:',
                    style: TextStyle(fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text(
                    'Date: ${DateFormat('EEEE, MMMM d, yyyy').format(DateTime.parse(slot.date))}'),
                Text('Time: ${slot.time}'),
                Text(
                    'Patient Type: ${isReturningPatient ? "Returning" : "New"} Patient'),
                SizedBox(height: 8),
                Text('Description:',
                    style: TextStyle(fontWeight: FontWeight.bold)),
                Text(description),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                Navigator.of(context).pop(); 
                setState(() {
                  selectedSlot = slot;
                });
                await bookAppointment();
              },
              child: Text('Confirm Booking'),
            ),
          ],
        );
      },
    );
  }

  void showRescheduleDialog(AvailableSlot slot) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Text('Reschedule Appointment'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Current Appointment:',
                    style: TextStyle(fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text(
                    'Date: ${DateFormat('EEEE, MMMM d, yyyy').format(DateTime.parse(currentAppointment!.date))}'),
                Text('Time: ${currentAppointment!.time}'),
                Text(
                    'Patient Type: ${currentAppointment!.isReturningPatient ? "Returning" : "New"} Patient'),
                SizedBox(height: 16),
                Text('New Appointment Details:',
                    style: TextStyle(fontWeight: FontWeight.bold)),
                SizedBox(height: 8),
                Text(
                    'Date: ${DateFormat('EEEE, MMMM d, yyyy').format(DateTime.parse(slot.date))}'),
                Text('Time: ${slot.time}'),
                Text(
                    'Patient Type: ${currentAppointment!.isReturningPatient ? "Returning" : "New"} Patient'),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                Navigator.of(context).pop();
                await rescheduleAppointment(slot);
              },
              child: Text('Confirm Reschedule'),
            ),
          ],
        );
      },
    );
  }

  Future<void> rescheduleAppointment(AvailableSlot newSlot) async {
    try {
      if (currentAppointment == null) {
        throw Exception('No current appointment found to reschedule');
      }

      if (currentAppointment!.id == null || currentAppointment!.id!.isEmpty) {
        throw Exception('Cannot reschedule: Appointment ID is missing');
      }

      final rescheduleData = {
        'date': newSlot.date,
        'time': newSlot.time,
        'status': 'rescheduled',
        'isReturningPatient': currentAppointment!.isReturningPatient,
        'description': currentAppointment!.description,
        'doctorId': widget.doctorId,
        'patientId': widget.patientId,
        'id': currentAppointment!.id
      };

      await appointmentService.rescheduleAppointment(
        widget.patientId,
        widget.doctorId,
        rescheduleData,
      );

      await fetchPatientAppointments();
      await fetchAvailableSlots();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Appointment rescheduled successfully!'),
          backgroundColor: Color.fromRGBO(40, 228, 196, 1.0),
        ),
      );

      setState(() {
        selectedSlot = null;
      });
    } catch (error) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(error.toString()),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  selectSlot(AvailableSlot slot) {

    bool hasExistingAppointment = currentAppointment != null &&
        currentAppointment!.doctorId == widget.doctorId &&
        (currentAppointment!.status == AppointmentStatus.booked ||
            currentAppointment!.status == AppointmentStatus.rescheduled);

    if (hasExistingAppointment) {
      showRescheduleDialog(slot);
    } else {
      if (description.trim().isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Please provide a description first'),
          ),
        );
        return;
      }
      showConfirmationDialog(slot);
    }
  }

  bookAppointment() async {
    try {
      if (selectedSlot == null) {
        throw Exception('No time slot selected');
      }

      if (description.trim().isEmpty) {
        throw Exception('Description is required');
      }

  

      final appointmentData = Appointment(
        doctorId: widget.doctorId,
        patientId: widget.patientId,
        description: description,
        isReturningPatient: isReturningPatient,
        date: selectedSlot?.date ?? '',
        time: selectedSlot?.time ?? '',
        status: AppointmentStatus.booked,
      );

      final result = await appointmentService.bookAppointment(appointmentData);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Appointment booked successfully!'),
          backgroundColor: Color.fromRGBO(40, 228, 196, 1.0),
        ),
      );

      setState(() {
        fetchAvailableSlots();
        description = ''; 
        selectedSlot = null;
      });
    } catch (error) {

      String errorMessage = 'Failed to book appointment';

      if (error is Exception) {
        errorMessage = error.toString();
      } else if (error is String) {
        errorMessage = error;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(errorMessage),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          "Book Appointment",
          style: TextStyle(color: Colors.white),
        ),

        backgroundColor: Color.fromRGBO(40, 228, 196, 1.0),
        elevation: 0,
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Color.fromRGBO(40, 228, 196, 1.0),
                borderRadius: BorderRadius.only(
                  bottomLeft: Radius.circular(30),
                  bottomRight: Radius.circular(30),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Dr. ${doctor.firstName} ${doctor.lastName}',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  SizedBox(height: 8),
                  Text(
                    doctor.specialty ?? 'family doc',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.8),
                      fontSize: 16,
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (currentAppointment == null) ...[
                    Container(
                      padding: EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.grey.withOpacity(0.1),
                            spreadRadius: 1,
                            blurRadius: 10,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Appointment Details',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Color.fromRGBO(97, 97, 97, 1),
                            ),
                          ),
                          SizedBox(height: 16),
                          TextField(
                            decoration: InputDecoration(
                              labelText: 'Description',
                              hintText: 'Please describe your symptoms or reason for visit',
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: BorderSide(color: Colors.grey[300]!),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: BorderSide(color: Color.fromRGBO(40, 228, 196, 1.0)),
                              ),
                              filled: true,
                              fillColor: Colors.grey[50],
                            ),
                            maxLines: 3,
                            onChanged: (value) {
                              setState(() {
                                description = value;
                              });
                            },
                          ),
                          SizedBox(height: 20),
                          Text(
                            'Patient Type',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: Color.fromRGBO(40, 228, 196, 1.0),
                            ),
                          ),
                          SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: () => setState(() {
                                    isReturningPatient = false;
                                  }),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: !isReturningPatient
                                        ? Color.fromRGBO(40, 228, 196, 1.0)

                                        : Colors.grey[300],
                                    padding: EdgeInsets.symmetric(vertical: 12),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  child: Text(
                                    'New Patient',
                                    style: TextStyle(
                                      color: !isReturningPatient
                                          ? Colors.white
                                          : Colors.grey[600],
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(width: 12),
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: () => setState(() {
                                    isReturningPatient = true;
                                  }),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: isReturningPatient
                                        ? Color.fromRGBO(40, 228, 196, 1.0)

                                        : Colors.grey[300],
                                    padding: EdgeInsets.symmetric(vertical: 12),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  child: Text(
                                    'Returning Patient',
                                    style: TextStyle(
                                      color: isReturningPatient
                                          ? Colors.white
                                          : Colors.grey[600],
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    SizedBox(height: 24),
                  ],
                  Container(
                      width: 500,
                    padding: EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.grey.withOpacity(0.1),
                          spreadRadius: 1,
                          blurRadius: 10,
                          offset: Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          currentAppointment != null
                              ? 'Select New Time Slot'
                              : 'Available Time Slots',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(40, 228, 196, 1.0),
                          ),
                        ),
                        SizedBox(height: 16),
                        if (slotsByDay.isNotEmpty)
                          ...slotsByDay.entries.map((entry) {
                            final date = entry.key;
                            final slots = entry.value;
                            return Container(
                              margin: EdgeInsets.only(bottom: 20),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    padding: EdgeInsets.symmetric(
                                        vertical: 8, horizontal: 12),
                                    decoration: BoxDecoration(
                                      color: Color.fromRGBO(40, 228, 196, 1.0)
                                          .withOpacity(0.1),
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: Text(
                                      DateFormat('EEEE, MMMM d, yyyy')
                                          .format(DateTime.parse(date)),
                                      style: TextStyle(
                                        fontWeight: FontWeight.bold,
                                        color: Color.fromRGBO(97, 97, 97, 1),
                                      ),
                                    ),
                                  ),
                                  SizedBox(height: 15 , width: 20,),
                                  Wrap(
                                    spacing: 10,
                                    runSpacing: 8,
                                    children: slots.map((slot) {
                                      bool isAvailable =
                                          slot.status.toLowerCase() == 'available';
                                      bool isSelected = selectedSlot?.time ==
                                              slot.time &&
                                          selectedSlot?.date == slot.date;

                                      return ElevatedButton(
                                        onPressed: isAvailable
                                            ? () => selectSlot(slot)
                                            : null,
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: isSelected
                                              ? Color.fromRGBO(
                                                  40, 228, 196, 1.0)

                                              : isAvailable
                                                  ? Colors.white
                                                  : Colors.grey[300],
                                          padding: EdgeInsets.symmetric(
                                              horizontal: 16, vertical: 12),
                                          shape: RoundedRectangleBorder(
                                            borderRadius:
                                                BorderRadius.circular(8),
                                            side: BorderSide(
                                              color: isSelected
                                                  ? Color.fromRGBO(40, 228, 196, 1.0)

                                                  : Colors.grey[300]!,
                                            ),
                                          ),
                                        ),
                                        child: Text(
                                          slot.time,
                                          style: TextStyle(
                                            color: isSelected
                                                ? Colors.white
                                                : isAvailable
                                                    ? Color.fromRGBO(40, 228, 196, 1.0)

                                                    : Colors.grey[600],
                                          ),
                                        ),
                                      );
                                    }).toList(),
                                  ),
                                ],
                              ),
                            );
                          }).toList()
                        else
                          Center(
                            child: Padding(
                              padding: const EdgeInsets.all(16.0),
                              child: Text(
                                'No available slots found',
                                style: TextStyle(
                                  color: Colors.grey[600],
                                  fontSize: 16,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
