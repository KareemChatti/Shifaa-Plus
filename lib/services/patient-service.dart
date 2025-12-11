import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import '../utils/authenticated_http_client.dart';

class PatientService {
  static const String baseUrl = 'http://10.0.2.2:8888/api/patients';

  static Future<Map<String, dynamic>?> getPatientProfile(int id) async {
    final response = await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/$id'));

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      return null;
    }
  }

  Future<Map<String, dynamic>?> signIn(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/signin'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    if (response.statusCode == 200) {
      Map<String, dynamic> patientData = jsonDecode(response.body);
      return patientData; 
    }  else {
      return null;
    }
  }
   Future<Map<String, dynamic>?> updatePatient(
     int id, Map<String, dynamic> patientData) async {
    final response = await AuthenticatedHttpClient.put(
      Uri.parse('$baseUrl/$id'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(patientData),
    );

    if (response.statusCode == 200) {
      return json.decode(response.body); 
    } else {
      return null;
    }
  }
  Future<Map<String, dynamic>?> updateProfileImage(int patientId, File image) async {
    try {
      final uri = Uri.parse('$baseUrl/$patientId/updateProfileImage');
      final request = http.MultipartRequest('PUT', uri)
        ..files.add(await http.MultipartFile.fromPath(
          'file',
          image.path,
          contentType: MediaType('image', 'jpeg'),
        ));

      final response = await AuthenticatedHttpClient.send(request);
      final responseBody = await response.stream.bytesToString();
      return jsonDecode(responseBody);
    } catch (e) {
      return null;
    }
  }

  Future<Map<String, dynamic>?> uploadProfileImage(int patientId, File image) async {
    try {
      final uri = Uri.parse('$baseUrl/$patientId/uploadProfileImage');
      final request = http.MultipartRequest('POST', uri)
        ..files.add(await http.MultipartFile.fromPath(
          'file',
          image.path,
          contentType: MediaType('image', 'jpeg'),
        ));

      final response = await AuthenticatedHttpClient.send(request);
      final responseBody = await response.stream.bytesToString();
      return jsonDecode(responseBody);
    } catch (e) {
      return null;
    }
  }

  String getProfileImageUrl(int patientId, String? profileImage) {
    if (profileImage != null && profileImage.startsWith('http')) {
      return profileImage;
    }
    return '$baseUrl/$patientId/profileImage';
  }
}
