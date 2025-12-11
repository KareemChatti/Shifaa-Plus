class MedicalHistory {
  String? id;
  String appointmentId;
  int patientId;
  int doctorId;
  String note;
  String date;
  String time;
  String? createdAt;
  String? updatedAt;

  MedicalHistory({
    this.id,
    required this.appointmentId,
    required this.patientId,
    required this.doctorId,
    required this.note,
    required this.date,
    required this.time,
    this.createdAt,
    this.updatedAt,
  });

  factory MedicalHistory.fromJson(Map<String, dynamic> json) => MedicalHistory(
        id: json['id'],
        appointmentId: json['appointmentId'],
        patientId: json['patientId'],
        doctorId: json['doctorId'],
        note: json['note'],
        date: json['date'],
        time: json['time'],
        createdAt: json['createdAt'],
        updatedAt: json['updatedAt'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'appointmentId': appointmentId,
        'patientId': patientId,
        'doctorId': doctorId,
        'note': note,
        'date': date,
        'time': time,
        'createdAt': createdAt,
        'updatedAt': updatedAt,
      };
}
