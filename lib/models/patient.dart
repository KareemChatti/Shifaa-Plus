enum Gender {
  MALE,
  FEMALE,
}

enum BloodType {
  A_POSITIVE,
  A_NEGATIVE,
  B_POSITIVE,
  B_NEGATIVE,
  O_POSITIVE,
  O_NEGATIVE,
  AB_POSITIVE,
  AB_NEGATIVE,
  DONT_KNOW,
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
  final Statee statee;
  final String city;
  final String postalCode;

  Address({
    required this.statee,
    required this.city,
    required this.postalCode,
  });
  Map<String, dynamic> toJson() {
    return {
      'statee': statee.toString().split('.').last,
      'city': city,
      'postalCode': postalCode,
    };
  }
  factory Address.fromJson(Map<String, dynamic> json) {
    return Address(
      statee: Statee.values.firstWhere(
        (e) => e.toString().split('.').last == json['statee'],
        orElse: () => Statee.BIZERTE,
      ),
      city: json['city'] ?? '',
      postalCode: json['postalCode'] ?? '',
    );
  }
}

class Patient {
  final int? id;
  final String firstName;
  final String lastName;
  final String birthDate;
  final Gender gender;
  final String phoneNumber;
  final BloodType bloodType;
  final List<String>? allergies;
  final List<String>? chronicDiseases;
  final Address address; 
  final String? profileImage;

  Patient({
    this.id,
    required this.firstName,
    required this.lastName,
    required this.birthDate,
    required this.gender,
    required this.phoneNumber,
    required this.bloodType,
    this.allergies,
    this.chronicDiseases,
    required this.address,
    this.profileImage,
  });

  factory Patient.fromJson(Map<String, dynamic> json) {
    final addressJson = json['address'] ?? {};
    return Patient(
      id: json['id'],
      firstName: json['firstName'] ?? '',
      lastName: json['lastName'] ?? '',
      birthDate: json['birthDate'] ?? '',
      gender: Gender.values.firstWhere(
        (e) => e.toString().split('.').last == json['gender'],
        orElse: () => Gender.MALE,
      ),
      phoneNumber: json['phoneNumber'] ?? '',
      bloodType: BloodType.values.firstWhere(
        (e) => e.toString().split('.').last == json['bloodType'],
        orElse: () => BloodType.DONT_KNOW,
      ),
      allergies: List<String>.from(json['allergies'] ?? []),
      chronicDiseases: List<String>.from(json['chronicDiseases'] ?? []),
      address: Address.fromJson(addressJson),
      profileImage: json['profileImage'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'firstName': firstName,
      'lastName': lastName,
      'phoneNumber': phoneNumber,
      'address': address.toJson(), 
      'bloodType': bloodType.toString().split('.').last,
      'allergies': allergies,
      'chronicDiseases': chronicDiseases,
      'profileImage': profileImage,
    };
  }
}
