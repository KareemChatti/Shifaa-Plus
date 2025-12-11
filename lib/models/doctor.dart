enum Gender {
  MALE,
  FEMALE,
}

enum Status {
  APPROVED,
  PENDING,
  REJECTED,
}

enum Statee {
  ARIANA,
  BEJA,
  BEN_AROUS,
  BIZERTE,
  GABES,
  GAFSA,
  JENDOUBA,
  KAIROUAN,
  KASSERINE,
  KEBILI,
  KEF,
  MAHDIA,
  MANOUBA,
  MEDENINE,
  MONASTIR,
  NABEUL,
  SFAX,
  SIDI_BOUZID,
  SILIANA,
  SOUSSE,
  TATAOUINE,
  TOZEUR,
  TUNIS,
  ZAGHOUAN,
}

class Address {
  Statee state;
  String city;
  String postalCode;

  Address({
    required this.state,
    required this.city,
    required this.postalCode,
  });

  factory Address.fromJson(Map<String, dynamic> json) {
    try {
      return Address(
        state: json['state'] != null
            ? Statee.values.firstWhere((e) => e.name == json['state'])
            : Statee.TUNIS,
        city: json['city'] ?? 'Unknown',
        postalCode: json['postalCode'] ?? '0000',
      );
    } catch (e) {
      print('Error parsing address JSON: $e');
      return Address(
        state: Statee.TUNIS,
        city: 'Unknown',
        postalCode: '0000',
      );
    }
  }

  Map<String, dynamic> toJson() {
    return {
      'state': state.name,
      'city': city,
      'postalCode': postalCode,
    };
  }
}

class Doctor {
  final int id;
  final String firstName;
  final String lastName;
  final String gender;
  final String specialty;
  final int yearsExperience;
  final String status;
  final Address address;
  final String email;
  final String? profileImage;

  Doctor({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.gender,
    required this.specialty,
    required this.yearsExperience,
    required this.status,
    required this.address,
    required this.email,
    this.profileImage,
  });

  factory Doctor.fromJson(Map<String, dynamic> json) {
    try {
      int parseYearsExperience(dynamic value) {
        if (value == null) return 0;
        if (value is int) return value;
        if (value is String) {
          try {
            return int.parse(value);
          } catch (e) {
            return 0;
          }
        }
        return 0;
      }

      return Doctor(
        id: json['id'] ?? 0,
        firstName: json['firstName'] ?? 'Unknown',
        lastName: json['lastName'] ?? 'Unknown',
        gender: json['gender'] ?? 'Unknown',
        specialty: json['specialty'] ?? 'General',
        yearsExperience: parseYearsExperience(json['yearsExperience']),
        status: json['status'] ?? 'Available',
        address: json['address'] != null
            ? Address.fromJson(json['address'])
            : Address(
                state: Statee.TUNIS,
                city: 'Unknown',
                postalCode: '0000',
              ),
        email: json['email'] ?? 'unknown@example.com',
        profileImage: json['profileImage'],
      );
    } catch (e, stackTrace) {
      rethrow;
    }
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'firstName': firstName,
      'lastName': lastName,
      'gender': gender,
      'specialty': specialty,
      'yearsExperience': yearsExperience.toString(),
      'status': status,
      'address': address.toJson(),
      'email': email,
      'profileImage': profileImage,
    };
  }
}

class Schedule {
  dynamic schedule;
  dynamic consultationDuration;
  int doctorId;
  List<AvailableDay> availableDays;
  int duration;

  Schedule({
    this.schedule,
    this.consultationDuration,
    required this.doctorId,
    required this.availableDays,
    required this.duration,
  });

  factory Schedule.fromJson(Map<String, dynamic> json) {
    return Schedule(
      schedule: json['schedule'],
      consultationDuration: json['consultationDuration'],
      doctorId: json['doctorId'],
      availableDays: (json['availableDays'] as List)
          .map((e) => AvailableDay.fromJson(e))
          .toList(),
      duration: json['duration'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'schedule': schedule,
      'consultationDuration': consultationDuration,
      'doctorId': doctorId,
      'availableDays': availableDays.map((e) => e.toJson()).toList(),
      'duration': duration,
    };
  }
}

class AvailableDay {
  int dayOfWeek;
  List<Slot> slots;

  AvailableDay({
    required this.dayOfWeek,
    required this.slots,
  });

  factory AvailableDay.fromJson(Map<String, dynamic> json) {
    return AvailableDay(
      dayOfWeek: json['dayOfWeek'],
      slots: (json['slots'] as List).map((e) => Slot.fromJson(e)).toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'dayOfWeek': dayOfWeek,
      'slots': slots.map((e) => e.toJson()).toList(),
    };
  }
}

class Slot {
  String startTime;
  String endTime;

  Slot({
    required this.startTime,
    required this.endTime,
  });

  factory Slot.fromJson(Map<String, dynamic> json) {
    return Slot(
      startTime: json['startTime'],
      endTime: json['endTime'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'startTime': startTime,
      'endTime': endTime,
    };
  }
}

class AvailableSlot {
  String date;
  String time;
  String
      status; // 'available' | 'booked' | 'rescheduled' | 'cancelled' | 'break' | 'day off' | 'passed' | 'unattended'
  int? duration;
  String? patientName;
  String? patientImage;

  AvailableSlot({
    required this.date,
    required this.time,
    required this.status,
    this.duration,
    this.patientName,
    this.patientImage,
  });
  factory AvailableSlot.fromJson(Map<String, dynamic> json) {
    return AvailableSlot(
      date: json['date'],
      time: json['time'],
      status: json['status'],
      duration: json['duration'],
      patientName: json['patientName'],
      patientImage: json['patientImage'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'date': date,
      'time': time,
      'status': status,
      'duration': duration,
      'patientName': patientName,
      'patientImage': patientImage,
    };
  }
}
class SlotByDate {
  String date;
  List<AvailableSlot> slots;

  SlotByDate({
    required this.date,
    required this.slots,
  });
  factory SlotByDate.fromJson(Map<String, dynamic> json) {
    var slotsList = json['slots'] as List;
    List<AvailableSlot> slots =
        slotsList.map((i) => AvailableSlot.fromJson(i)).toList();

    return SlotByDate(
      date: json['date'],
      slots: slots,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'date': date,
      'slots': slots.map((slot) => slot.toJson()).toList(),
    };
  }
}
