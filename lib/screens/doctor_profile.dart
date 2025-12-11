import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:typed_data';
import 'package:patient_app/screens/booking.dart';
import 'package:patient_app/services/doctor-service.dart';
import '../utils/authenticated_http_client.dart';


class DoctorProfileScreen extends StatefulWidget {
  final int patientId;
  final int doctorId;

  const DoctorProfileScreen(
      {Key? key, required this.patientId, required this.doctorId})
      : super(key: key);

  @override
  _DoctorProfileScreenState createState() => _DoctorProfileScreenState();
}

class _DoctorProfileScreenState extends State<DoctorProfileScreen> {
  late int patientId;
  late int doctorId;
  final _doctorService = DoctorService();
  Map<String, dynamic>? doctor;
  Map<String, dynamic>? patient;
  bool canRate = false;
  int rating = 0;
  String feedback = '';
  List<Map<String, dynamic>> allReviews = [];
  Map<String, dynamic>? highestRatedReview;
  int ratingsCount = 0;
  int fiveStarPercentage = 0;
  bool showReviewsModal = false;
  TextEditingController _feedbackController = TextEditingController();

  @override
  void initState() {
    super.initState();
    patientId = widget.patientId;
    doctorId = widget.doctorId;
    fetchDoctorData();
    fetchPatientData();
    fetchExistingReview();
    fetchDoctorRatings();
    hasPassedAppointment();
  }

  Future<void> fetchDoctorData() async {
    try {
      final response = await AuthenticatedHttpClient.get(
          Uri.parse('http://10.0.2.2:8888/api/doctors/$doctorId'));

      if (response.statusCode == 200) {
        final doctorData = json.decode(response.body);
        setState(() {
          doctor = doctorData;
        });
      } else {
        throw Exception('Failed to load doctor data');
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load doctor information')),
      );
    }
  }

  Future<void> hasPassedAppointment() async {
    final response = await AuthenticatedHttpClient.get(
      Uri.parse('http://10.0.2.2:8888/api/appointments/patient/$patientId'),
    );

    if (response.statusCode == 200) {
      final List<dynamic> appointments = json.decode(response.body);
      final passedAppointment = appointments.any((appointment) =>
          appointment['doctorId'] == doctorId &&
          appointment['status'] == 'passed');

      setState(() {
        canRate = passedAppointment;
      });
    } else {
      setState(() {
        canRate = false;
      });
    }
  }
  Future<void> fetchPatientData() async {
    final response = await AuthenticatedHttpClient.get(
        Uri.parse('http://10.0.2.2:8888/patients/api/$patientId'));

    if (response.statusCode == 200) {
      final patientData = json.decode(response.body);
      setState(() {
        patient = patientData;
      });
    } else {
      throw Exception('Failed to load patient data');
    }
  }

  Future<void> fetchExistingReview() async {
    final response = await AuthenticatedHttpClient.get(Uri.parse(
        'http://10.0.2.2:8888/api/ratings/$doctorId/patient/$patientId'));

    if (response.statusCode == 200) {
      final reviewData = json.decode(response.body);
      setState(() {
        highestRatedReview ??= reviewData;
        rating = reviewData['rating'];
        feedback = reviewData['feedback'];
        _feedbackController.text = feedback;
      });
    } else if (response.statusCode != 404) {
      throw Exception('Failed to load existing review');
    }
  }

  Future<void> fetchDoctorRatings() async {
    final response = await AuthenticatedHttpClient.get(
      Uri.parse('http://10.0.2.2:8888/api/ratings/$doctorId'),
    );

    if (response.statusCode == 200) {
      final List<dynamic> reviewsData = json.decode(response.body);

      final fiveStarReviews =
          reviewsData.where((review) => review['rating'] == 5).toList();
      for (final review in fiveStarReviews) {
        final reviewerId = review['patient']['id'];
        final apptRes = await AuthenticatedHttpClient.get(
          Uri.parse(
              'http://10.0.2.2:8888/api/appointments/patient/$reviewerId'),
        );

        if (apptRes.statusCode == 200) {
          final List<dynamic> appts = json.decode(apptRes.body);
          final passed = appts
              .any((a) => a['doctorId'] == doctorId && a['status'] == 'passed');

          if (passed) {
            setState(() {
              highestRatedReview = review;
            });
            break; 
          }
        }
      }

      setState(() {
        allReviews = reviewsData.cast<Map<String, dynamic>>();
        ratingsCount = allReviews.length;
        fiveStarPercentage = (allReviews.isNotEmpty) ?
            (fiveStarReviews.length * 100) ~/ allReviews.length : 0;
      });
    } else {
      throw Exception('Failed to load doctor ratings');
    }
  }

  Future<void> submitRating() async {
    final response = await AuthenticatedHttpClient.post(
      Uri.parse('http://10.0.2.2:8888/api/ratings'),
      headers: <String, String>{
        'Content-Type': 'application/json',
      },
      body: json.encode({
        'doctor': {'id': widget.doctorId},
        'patient': {'id': patientId},
        'rating': rating,
        'feedback': feedback,
      }),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      fetchDoctorRatings();
      fetchExistingReview();
    } else {
      throw Exception('Failed to submit/update rating');
    }
  }

  void setRating(int value) {
    setState(() {
      rating = value;
      feedback =
          value > 0 ? feedback : '';
    });
  }

  void openReviewsModal() {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return Dialog(
          backgroundColor: const Color.fromARGB(255, 255, 255, 255),
          insetPadding: EdgeInsets.symmetric(horizontal: 20, vertical: 100),
          child: ClipRRect(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Align(
                      alignment: Alignment.topRight,
                      child: IconButton(
                        icon: Icon(Icons.close),
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    ),
                    Text(
                      'All Reviews',
                      style:
                          TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 12),
                    ...allReviews.map((review) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8.0),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: List.generate(
                                review['rating'],
                                (index) => Icon(Icons.star,
                                    color: Colors.yellow, size: 20),
                              ),
                            ),
                            Text('"${review['feedback']}"'),
                            Text(
                                '- ${review['patient']['firstName']} ${review['patient']['lastName']}'),
                            Text(
                                '${review['createdAt']}',
                                style: TextStyle(
                                    color: Colors.grey, fontSize: 12)),
                          ],
                        ),
                      );
                    }).toList(),
                  ],
                ),
              ),
            ),
          
        );
      },
    );
  }
  @override
  Widget build(BuildContext context) {
    if (doctor == null) {
      return Scaffold(
        appBar: AppBar(
          title: Text('Doctor Profile'),
          backgroundColor: Color.fromRGBO(40, 228, 196, 1.0), 
        ),
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
      title: Text(
          'Dr. ${doctor?['firstName']} ${doctor?['lastName']}',
          style: TextStyle(color: const Color.fromARGB(255, 0, 0, 0)),
        ),

        backgroundColor: Color.fromRGBO(40, 228, 196, 1.0)
, 
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              decoration: BoxDecoration(
                color: Colors.white,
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
                children: [
                  SizedBox(height: 20),
                  Center(
                    child: FutureBuilder<Uint8List>(
                      future: _doctorService.getProfileImageUrl(id: doctorId).then((blob) => blob),
                      builder: (context, snapshot) {
                        if (snapshot.connectionState == ConnectionState.waiting) {
                          return CircularProgressIndicator();
                        }
                        
                        if (snapshot.hasError || !snapshot.hasData) {
                          return CircleAvatar(
                            radius: 60,
                            backgroundColor: Colors.grey[200],
                            child: Icon(Icons.person, color: Colors.grey[400], size: 60),
                          );
                        }

                        return CircleAvatar(
                          radius: 60,
                          backgroundColor: Colors.grey[200],
                          backgroundImage: MemoryImage(snapshot.data!),
                          onBackgroundImageError: (exception, stackTrace) {
                          },
                        );
                      },
                    ),
                  ),
                  SizedBox(height: 16),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Text(
                          'Dr. ${doctor?['firstName']} ${doctor?['lastName']}',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                            color: Color.fromRGBO(87, 87, 87, 1),
                          ),
                        ),
                        SizedBox(height: 8),
                        Text(
                          '${doctor?['specialty']}',
                          style: TextStyle(
                            fontSize: 18,
                            color: Color.fromRGBO(40, 228, 196, 1.0),
                          ),
                        ),
                        SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.location_on, color: Color.fromRGBO(40, 228, 196, 1.0), size: 16),
                            SizedBox(width: 4),
                            Text(
                              '${doctor?['address']['state']}, ${doctor?['address']['city']}',
                              style: TextStyle(
                                fontSize: 16,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 20),
                ],
              ),
            ),
            Container(
              margin: EdgeInsets.all(16),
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
                    'Highlights',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF1A237E),
                    ),
                  ),
                  SizedBox(height: 16),
                  _buildHighlightItem('✅', 'Highly recommended', '$fiveStarPercentage% of patients gave this doctor 5 stars'),
                  _buildHighlightItem('🏆', 'Experienced Professional', '${doctor?['yearsExperience']} years of expertise in ${doctor?['specialty']}'),
                  _buildHighlightItem('⏳', 'Excellent wait time', '98% of patients waited less than 30 minutes'),
                  _buildHighlightItem('📅', 'New patient appointments', 'Available slots for new patients'),
                ],
              ),
            ),
            Container(
              margin: EdgeInsets.symmetric(horizontal: 16),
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
                    'About',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF1A237E),
                    ),
                  ),
                  SizedBox(height: 8),
                  Text(
                    '${doctor?['bio']}',
                    style: TextStyle(
                      fontSize: 16,
                      color: Colors.grey[800],
                      height: 1.5,
                    ),
                  ),
                ],
              ),
            ),

            if (highestRatedReview != null)
              Container(
                margin: EdgeInsets.all(16),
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
                      'Highest Rated Review',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF1A237E),
                      ),
                    ),
                    SizedBox(height: 12),
                    Row(
                      children: [
                        Icon(Icons.star, color: Colors.amber),
                        SizedBox(width: 4),
                        Text(
                          '${highestRatedReview?['rating']}',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 8),
                    Text(
                      '"${highestRatedReview?['feedback']}"',
                      style: TextStyle(
                        fontSize: 16,
                        fontStyle: FontStyle.italic,
                        color: Colors.grey[800],
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      '- ${highestRatedReview?['patient']['firstName']} ${highestRatedReview?['patient']['lastName']}',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: Color.fromRGBO(40, 228, 196, 1.0),
                      ),
                    ),
                    Text(
                      '${highestRatedReview?['createdAt']}',
                      style: TextStyle(
                        color: Colors.grey[600],
                        fontSize: 12,
                      ),
                    ),
                    SizedBox(height: 12),
                    TextButton(
                      onPressed: openReviewsModal,
                      child: Text(
                        'See all $ratingsCount reviews',
                        style: TextStyle(
                          color: Color.fromRGBO(40, 228, 196, 1.0),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            if (canRate)
              Container(
                margin: EdgeInsets.all(16),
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
                      'Rate this Doctor',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF1A237E),
                      ),
                    ),
                    SizedBox(height: 12),
                    Row(
                      children: List.generate(5, (index) {
                        return IconButton(
                          icon: Icon(
                            Icons.star,
                            color: index < rating ? Colors.amber : Colors.grey,
                            size: 32,
                          ),
                          onPressed: () => setRating(index + 1),
                        );
                      }),
                    ),
                    if (rating > 0)
                      TextField(
                        controller: _feedbackController,
                        onChanged: (value) {
                          setState(() {
                            feedback = value;
                          });
                        },
                        decoration: InputDecoration(
                          hintText: 'Leave feedback',
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(8),
                            borderSide: BorderSide(color: Color(0xFF4CAF50)),
                          ),
                        ),
                        maxLines: 3,
                      ),
                    SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: submitRating,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Color.fromRGBO(40, 228, 196, 1.0),
                          padding: EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                        child: Text(
                          'Submit Rating',
                          style: TextStyle(
                            color: Color.fromRGBO(255, 255, 255, 1),
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            if (!canRate)
              Container(
                margin: EdgeInsets.all(16),
                padding: EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.red[50],
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.red[200]!),
                ),
                child: Row(
                  children: [
                    Icon(Icons.info_outline, color: Colors.red),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '😅 You can\'t rate this doctor yet.',
                        style: TextStyle(color: Colors.red[700]),
                      ),
                    ),
                  ],
                ),
              ),
            Container(
              margin: EdgeInsets.all(16),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (context) => PatientDoctorProfilePage(
                          patientId: patientId,
                          doctorId: doctorId,
                        ),
                      ),
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Color.fromRGBO(40, 228, 196, 1.0),
                    padding: EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Text(
                    'Book Appointment',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(height: 16),
          ],
        ),
      ),
    );
  }

  Widget _buildHighlightItem(String emoji, String title, String subtitle) {
    return Padding(
      padding: EdgeInsets.only(bottom: 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            emoji,
            style: TextStyle(fontSize: 24),
          ),
          SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF1A237E),
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _feedbackController.dispose();
    super.dispose();
  }
}
