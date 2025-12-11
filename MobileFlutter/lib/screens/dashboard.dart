import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:patient_app/screens/booking.dart';
import 'package:patient_app/screens/doctor_profile.dart';
import 'package:patient_app/screens/patientSignIn.dart';
import 'package:patient_app/screens/profile.dart';
import '../models/appointment.dart';
import '../models/medicalhistory.dart';
import '../services/doctor-service.dart';
import '../services/appointment-service.dart';
import '../services/medicalhistory-service.dart';
import '../services/patient-service.dart';
import 'dart:convert';
import 'dart:ui';
import 'dart:typed_data';

class Dashboard extends StatefulWidget {
  final int patientId; 

  const Dashboard({Key? key, required this.patientId}) : super(key: key);

  @override
  _PatientDashboardState createState() => _PatientDashboardState();
}

class dashboard extends StatefulWidget {
  final int patientId;
  const dashboard({Key? key, required this.patientId}) : super(key: key);

  @override
  _PatientDashboardState createState() => _PatientDashboardState();
}

class _PatientDashboardState extends State<dashboard> {
  final _doctorService = DoctorService();
  final _appointmentService = AppointmentService();
  final _patientService = PatientService();
  final TextEditingController _searchController = TextEditingController();
  String searchQuery = '';
  List<Map<String, dynamic>> filteredDoctors = [];

  List<Map<String, dynamic>> doctors = [];
  List<Map<String, dynamic>> availableDoctors = []; 
  List<Appointment> appointments = [];
  bool isLoading = true;
  late final int loggedInPatientId;
  List<MedicalHistory> medicalHistoryList = [];
  bool isLoadingHistory = false;
  String? patientState; 

  @override
  void initState() {
    super.initState();
    loggedInPatientId = widget.patientId;
    loadData();
    filteredDoctors = doctors;
    _loadMedicalHistory();
  }

  void _loadMedicalHistory() async {
    setState(() => isLoadingHistory = true);
    try {
      final service = MedicalHistoryService();
      final history =
          await service.getMedicalHistoryForPatient(loggedInPatientId);
      setState(() {
        medicalHistoryList = history;
      });
    } catch (e) {
    } finally {
      setState(() => isLoadingHistory = false);
    }
  }

  Future<void> loadData() async {
    try {
      final fetchedDoctors = await _doctorService.getAllDoctors();
      final appointmentsList = await _appointmentService
          .getAppointmentsForPatient(loggedInPatientId);
      final patientData = await PatientService.getPatientProfile(loggedInPatientId);
      setState(() {
        patientState = patientData?['address']?['statee'];
      });
      if (patientState != null) {
        try {
          final stateDoctors = await _doctorService.getDoctorsByState(patientState!);
          setState(() {
            availableDoctors = stateDoctors;
          });
        } catch (e) {
          setState(() {
            availableDoctors = doctors;
          });
        }
      } else {
        setState(() {
          availableDoctors = doctors;
        });
      }

      setState(() {
        doctors = fetchedDoctors.map((d) => d.toJson()).toList();
        filteredDoctors = List.from(doctors);
        appointments = appointmentsList
            .where((a) =>
                a.status == AppointmentStatus.booked ||
                a.status == AppointmentStatus.rescheduled)
            .toList();


        isLoading = false;
      });
    } catch (e, stackTrace) {
      setState(() {
        isLoading = false;
      });
    }
  }

  void _filterDoctors(String query) {
    setState(() {
      searchQuery = query.toLowerCase();
      filteredDoctors = doctors.where((doctor) {
        final name = (doctor['firstName'] + ' ' + doctor['lastName']).toLowerCase();
        final specialty = (doctor['specialty'] ?? '').toLowerCase();
        final state = (doctor['address']?['state'] ?? '').toLowerCase();

        return name.contains(searchQuery) ||
            specialty.contains(searchQuery) ||
            state.contains(searchQuery);
      }).toList();
    });
  }

  void _showCancellationDialog(Appointment appointment) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Text('Cancel Appointment'),
          content: Text('Are you sure you want to cancel this appointment?'),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text('No'),
            ),
            TextButton(
              onPressed: () {
                cancelAppointment(appointment.patientId, appointment.doctorId);
                Navigator.of(context).pop();
              },
              child: Text('Yes'),
            ),
          ],
        );
      },
    );
  }


  void cancelAppointment(int patientId, int doctorId) async {
    try {
      await _appointmentService.cancelAppointment(patientId, doctorId);
      setState(() {
        appointments.removeWhere(
            (a) => a.patientId == patientId && a.doctorId == doctorId);
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Appointment cancelled successfully')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to cancel appointment: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          "Dashboard",
          style: TextStyle(color: const Color.fromARGB(255, 0, 0, 0)),
        ),

        backgroundColor: Color.fromRGBO(40, 228, 196, 1.0)
,
        elevation: 0,
      ),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            DrawerHeader(
              decoration: BoxDecoration(
                color: Color.fromRGBO(40, 228, 196, 1.0),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Image.asset('assets/img/shifa.png', height: 90),
                  SizedBox(height: 0),
                  
                ],
              ),
            ),
            ListTile(
             leading: Icon(
                Icons.dashboard,
                color: Color.fromRGBO(40, 228, 196, 1.0),
              ),

              title: Text('Dashboard'),
              onTap: () => Navigator.pop(context),
            ),
            ListTile(
              leading: Icon(Icons.person, color: Color.fromRGBO(40, 228, 196, 1.0)),
              title: Text('Profile'),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => PatientProfileScreen(patientId: loggedInPatientId),
                  ),
                );
              },
            ),
            ListTile(
              leading: Icon(Icons.logout, color: Color.fromRGBO(40, 228, 196, 1.0)),
              title: Text('Sign Out'),
              onTap: () {
                Navigator.pushReplacement(
                  context,
                  MaterialPageRoute(builder: (_) => PatientSignin()),
                );
              },
            ),
          ],
        ),
      ),
      body: isLoading
          ? Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: loadData,
              child: ListView(
                padding: const EdgeInsets.all(16.0),
                children: [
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
                    child: Row(
                      children: [
                        FutureBuilder<Map<String, dynamic>?>(
                          future: PatientService.getPatientProfile(widget.patientId),
                          builder: (context, snapshot) {
                            if (snapshot.connectionState == ConnectionState.waiting) {
                              return CircleAvatar(
                                radius: 30,
                                backgroundColor: Colors.grey[200],
                                child: CircularProgressIndicator(),
                              );
                            }
                            
                            if (snapshot.hasError || !snapshot.hasData) {
                              return CircleAvatar(
                                radius: 30,
                                backgroundColor: Color.fromRGBO(40, 228, 196, 1.0)
                                        .withOpacity(0.1),
                                child: Icon(
                                  Icons.person,
                                  size: 30,
                                  color: Color.fromRGBO(40, 228, 196, 1.0),
                                ),
                              );
                            }

                            final patientData = snapshot.data!;
                            final profileImageUrl = _patientService.getProfileImageUrl(widget.patientId, patientData['profileImage']);
                            
                            return CircleAvatar(
                              radius: 30,
                              backgroundColor: Colors.grey[200],
                              backgroundImage: NetworkImage(profileImageUrl),
                              onBackgroundImageError: (_, __) {
                              },
                              
                            );
                          },
                        ),
                        SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Welcome!',
                                style: TextStyle(
                                  fontSize: 14,
                                  color: Color(0xFF4CAF50),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                              SizedBox(height: 4),
                              FutureBuilder<Map<String, dynamic>?>(
                                future: PatientService.getPatientProfile(widget.patientId),
                                builder: (context, snapshot) {
                                  if (snapshot.connectionState == ConnectionState.waiting) {
                                    return Text(
                                      "Loading...",
                                      style: TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                        color: Color.fromRGBO(40, 228, 196, 1.0),
                                      ),
                                    );
                                  }
                                  
                                  if (snapshot.hasError || !snapshot.hasData) {
                                    return Text(
                                      "Patient",
                                      style: TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                        color:
                                            Color.fromRGBO(40, 228, 196, 1.0),
                                      ),
                                    );
                                  }

                                  final patientData = snapshot.data!;
                                  return Text(
                                    "${patientData['firstName']} ${patientData['lastName']}",
                                    style: TextStyle(
                                      fontSize: 20,
                                      fontWeight: FontWeight.bold,
                                      color: Color.fromRGBO(73, 73, 73, 1),
                                    ),
                                  );
                                },
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 24),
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
                          'Search Doctors',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(51, 51, 51, 1),
                          ),
                        ),
                        SizedBox(height: 12),
                        TextField(
                          controller: _searchController,
                          onChanged: _filterDoctors,
                          decoration: InputDecoration(
                            hintText: 'Search by name, state or specialty',
                            prefixIcon: Icon(Icons.search, color: Color.fromRGBO(40, 228, 196, 1.0)),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(10),
                              borderSide: BorderSide(color: Colors.grey[300]!),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(10),
                              borderSide: BorderSide(color: Color(0xFF4CAF50)),
                            ),
                            filled: true,
                            fillColor: Colors.grey[50],
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 24),
                  if (_searchController.text.isNotEmpty)
                    ...filteredDoctors.map((doctor) {
                      return Container(
                        margin: EdgeInsets.only(bottom: 16),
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
                        child: ListTile(
                          contentPadding: EdgeInsets.all(16),
                          leading: FutureBuilder<Uint8List>(
                            future: _doctorService.getProfileImageUrl(id: doctor["id"]).then((blob) => blob),
                            builder: (context, snapshot) {
                              if (snapshot.connectionState == ConnectionState.waiting) {
                                return CircleAvatar(
                                  backgroundColor: Colors.grey[200],
                                  child: CircularProgressIndicator(),
                                );
                              }
                              
                              if (snapshot.hasError || !snapshot.hasData) {
                                return CircleAvatar(
                                  backgroundColor: Colors.grey[200],
                                  child: Icon(Icons.person, color: Colors.grey[400]),
                                );
                              }

                              return CircleAvatar(
                                backgroundColor: Colors.grey[200],
                                backgroundImage: MemoryImage(snapshot.data!),
                              );
                            },
                          ),
                          title: Text(
                            'Dr. ${doctor['firstName']} ${doctor['lastName']}',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              color: Color.fromRGBO(54, 54, 54, 1),
                            ),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SizedBox(height: 4),
                              if (doctor['specialty'] != null)
                                Text(
                                  'Specialty: ${doctor['specialty']}',
                                  style: TextStyle(color: Color(0xFF4CAF50)),
                                ),
                              if (doctor['bio'] != null)
                                Text(
                                  '${doctor['bio']}',
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(color: Colors.grey[600]),
                                ),
                            ],
                          ),
                          trailing: Icon(Icons.arrow_forward_ios, color: Color.fromRGBO(40, 228, 196, 1.0)),
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => DoctorProfileScreen(
                                  patientId: widget.patientId,
                                  doctorId: doctor["id"],
                                ),
                              ),
                            );
                          },
                        ),
                      );
                    }),
                  Container(
                    margin: EdgeInsets.symmetric(vertical: 16),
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
                          'Medical History',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(51, 51, 51, 1),
                          ),
                        ),
                        SizedBox(height: 16),
                        isLoadingHistory
                            ? Center(child: CircularProgressIndicator())
                            : medicalHistoryList.isEmpty
                                ? Center(
                                    child: Text(
                                      'No medical history found.',
                                      style: TextStyle(color: Colors.grey[600]),
                                    ),
                                  )
                                : ListView.builder(
                                    shrinkWrap: true,
                                    physics: NeverScrollableScrollPhysics(),
                                    itemCount: medicalHistoryList.length,
                                    itemBuilder: (context, index) {
                                      final history = medicalHistoryList[index];
                                      final doctor = doctors.firstWhere(
                                        (d) => d['id'] == history.doctorId,
                                        orElse: () => {},
                                      );
                                      return Container(
                                        margin: EdgeInsets.only(bottom: 12),
                                        padding: EdgeInsets.all(12),
                                        decoration: BoxDecoration(
                                          color: Colors.grey[50],
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: Colors.grey[200]!),
                                        ),
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              children: [
                                                FutureBuilder<Uint8List>(
                                                  future: _doctorService.getProfileImageUrl(id: history.doctorId).then((blob) => blob),
                                                  builder: (context, snapshot) {
                                                    if (snapshot.connectionState == ConnectionState.waiting) {
                                                      return CircleAvatar(
                                                        radius: 16,
                                                        backgroundColor: Colors.grey[200],
                                                        child: CircularProgressIndicator(),
                                                      );
                                                    }
                                                    
                                                    if (snapshot.hasError || !snapshot.hasData) {
                                                      return CircleAvatar(
                                                        radius: 16,
                                                        backgroundColor: Colors.grey[200],
                                                        child: Icon(Icons.person, color: Colors.grey[400], size: 16),
                                                      );
                                                    }

                                                    return CircleAvatar(
                                                      radius: 16,
                                                      backgroundColor: Colors.grey[200],
                                                      backgroundImage: MemoryImage(snapshot.data!),
                                                    );
                                                  },
                                                ),
                                                SizedBox(width: 8),
                                                Expanded(
                                                  child: Text(
                                                    'Dr. ${doctor.isNotEmpty ? doctor['firstName'] + ' ' + doctor['lastName'] : 'Unknown'}',
                                                    style: TextStyle(
                                                      fontWeight: FontWeight.bold,
                                                      color: Color.fromRGBO(2, 2, 2, 1),
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                            SizedBox(height: 8),
                                            Text(
                                              history.note,
                                              style: TextStyle(color: Colors.grey[800]),
                                            ),
                                            SizedBox(height: 8),
                                            Text(
                                              '${history.date} | ${history.time}',
                                              style: TextStyle(
                                                fontSize: 12,
                                                color: Colors.grey[600],
                                              ),
                                            ),
                                          ],
                                        ),
                                      );
                                    },
                                  ),
                      ],
                    ),
                  ),
                  Container(
                    margin: EdgeInsets.symmetric(vertical: 16),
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
                          'Upcoming Appointments',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(51, 51, 51, 1),
                          ),
                        ),
                        SizedBox(height: 16),
                        ...appointments.map((appointment) {
                          final doctor = doctors.firstWhere(
                            (d) => d['id'] == appointment.doctorId,
                            orElse: () => {},
                          );
                          return Container(
                            margin: EdgeInsets.only(bottom: 12),
                            padding: EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.grey[50],
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: Colors.grey[200]!),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    FutureBuilder<Uint8List>(
                                      future: _doctorService.getProfileImageUrl(id: appointment.doctorId).then((blob) => blob),
                                      builder: (context, snapshot) {
                                        if (snapshot.connectionState == ConnectionState.waiting) {
                                          return CircleAvatar(
                                            radius: 16,
                                            backgroundColor: Colors.grey[200],
                                            child: CircularProgressIndicator(),
                                          );
                                        }
                                        
                                        if (snapshot.hasError || !snapshot.hasData) {
                                          return CircleAvatar(
                                            radius: 16,
                                            backgroundColor: Colors.grey[200],
                                            child: Icon(Icons.person, color: Colors.grey[400], size: 16),
                                          );
                                        }

                                        return CircleAvatar(
                                          radius: 16,
                                          backgroundColor: Colors.grey[200],
                                          backgroundImage: MemoryImage(snapshot.data!),
                                        );
                                      },
                                    ),
                                    SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        'Dr. ${doctor.isNotEmpty ? doctor['firstName'] + ' ' + doctor['lastName'] : 'Unknown'}',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          color: Color.fromRGBO(8, 8, 8, 1),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                SizedBox(height: 8),
                                Text(
                                  'Date: ${DateFormat('MMMM d, yyyy').format(DateTime.parse(appointment.date))}',
                                  style: TextStyle(color: Colors.grey[800]),
                                ),
                                Text(
                                  'Time: ${appointment.time}',
                                  style: TextStyle(color: Colors.grey[800]),
                                ),
                                if (appointment.description != null)
                                  Text(
                                    'Description: ${appointment.description}',
                                    style: TextStyle(color: Colors.grey[800]),
                                  ),
                                SizedBox(height: 8),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.end,
                                  children: [
                                    TextButton.icon(
                                      icon: Icon(Icons.edit_calendar, color: Color(0xFF4CAF50)),
                                      label: Text(
                                        'Reschedule',
                                        style: TextStyle(color: Color(0xFF4CAF50)),
                                      ),
                                      onPressed: () {
                                        Navigator.push(
                                          context,
                                          MaterialPageRoute(
                                            builder: (context) => PatientDoctorProfilePage(
                                              patientId: loggedInPatientId,
                                              doctorId: appointment.doctorId,
                                            ),
                                          ),
                                        );
                                      },
                                    ),
                                    SizedBox(width: 8),
                                    TextButton.icon(
                                      icon: Icon(Icons.cancel, color: Colors.red),
                                      label: Text(
                                        'Cancel',
                                        style: TextStyle(color: Colors.red),
                                      ),
                                      onPressed: () => _showCancellationDialog(appointment),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          );
                        }),
                      ],
                    ),
                  ),
                  Container(
                    margin: EdgeInsets.symmetric(vertical: 16),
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
                          'Doctors in your area',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(51, 51, 51, 1),
                          ),
                        ),
                        SizedBox(height: 16),
                        if (availableDoctors.isEmpty)
                          Center(
                            child: Padding(
                              padding: const EdgeInsets.all(16.0),
                              child: Text(
                                'No doctors available in your state at the moment',
                                style: TextStyle(color: Colors.grey[600]),
                              ),
                            ),
                          )
                        else
                          ...availableDoctors.map((doctor) {
                            return Container(
                              margin: EdgeInsets.only(bottom: 12),
                              decoration: BoxDecoration(
                                color: Colors.grey[50],
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: Colors.grey[200]!),
                              ),
                              child: ListTile(
                                contentPadding: EdgeInsets.all(12),
                                leading: FutureBuilder<Uint8List>(
                                  future: _doctorService.getProfileImageUrl(id: doctor["id"]).then((blob) => blob),
                                  builder: (context, snapshot) {
                                    if (snapshot.connectionState == ConnectionState.waiting) {
                                      return CircleAvatar(
                                        backgroundColor: Colors.grey[200],
                                        child: CircularProgressIndicator(),
                                      );
                                    }
                                    
                                    if (snapshot.hasError || !snapshot.hasData) {
                                      return CircleAvatar(
                                        backgroundColor: Colors.grey[200],
                                        child: Icon(Icons.person, color: Colors.grey[400]),
                                      );
                                    }

                                    return CircleAvatar(
                                      backgroundColor: Colors.grey[200],
                                      backgroundImage: MemoryImage(snapshot.data!),
                                    );
                                  },
                                ),
                                title: Text(
                                  'Dr. ${doctor['firstName']} ${doctor['lastName']}',
                                  style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    color: Color.fromRGBO(26, 26, 26, 1),
                                  ),
                                ),
                                subtitle: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (doctor['specialty'] != null)
                                      Text(
                                        'Specialty: ${doctor['specialty']}',
                                        style: TextStyle(color: Color(0xFF4CAF50)),
                                      ),
                                    if (doctor['address']?['state'] != null)
                                      Text(
                                        'Location: ${doctor['address']['state']}',
                                        style: TextStyle(color: Colors.grey[600]),
                                      ),
                                  ],
                                ),
                                trailing: Icon(Icons.arrow_forward_ios, color: Color.fromRGBO(40, 228, 196, 1.0)),
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => DoctorProfileScreen(
                                        patientId: widget.patientId,
                                        doctorId: doctor['id'],
                                      ),
                                    ),
                                  );
                                },
                              ),
                            );
                          }).toList(),
                      ],
                    ),
                  ),
                  SizedBox(height: 16),
                ],
              ),
            ),
    );
  }
}
