enum AppointmentStatus { booked, cancelled, rescheduled, passed, unattended }

class Appointment {
  String? id;
  int doctorId;
  int patientId;
  String description;
  bool isReturningPatient;
  String date;
  String time;
  AppointmentStatus status;
  String? createdAt;
  String? updatedAt;

  Appointment({
    this.id,
    required this.doctorId,
    required this.patientId,
    required this.description,
    required this.isReturningPatient,
    required this.date,
    required this.time,
    required this.status,
    this.createdAt,
    this.updatedAt,
  });
  factory Appointment.fromJson(Map<String, dynamic> json) {
    AppointmentStatus status;
    try {
      String statusStr = (json['status'] as String).toLowerCase();
      status = AppointmentStatus.values.firstWhere(
        (e) => e.name.toLowerCase() == statusStr,
        orElse: () => AppointmentStatus.booked,
      );
    } catch (e) {
      status = AppointmentStatus.booked;
    }

    return Appointment(
      id: json['_id'] ?? json['id'],
      doctorId: json['doctorId'],
      patientId: json['patientId'],
      description: json['description'],
      isReturningPatient: json['isReturningPatient'],
      date: json['date'],
      time: json['time'],
      status: status,
      createdAt: json['createdAt'],
      updatedAt: json['updatedAt'],
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        '_id': id, 
        'doctorId': doctorId,
        'patientId': patientId,
        'description': description,
        'isReturningPatient': isReturningPatient,
        'date': date,
        'time': time,
        'status': status.name.toLowerCase(),
        'createdAt': createdAt,
        'updatedAt': updatedAt,
      };
}
