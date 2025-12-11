import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import '../models/doctor.dart';
import '../utils/authenticated_http_client.dart';

class ImageData {
  final String url;
  final bool isBase64;

  ImageData({required this.url, required this.isBase64});
}

class DoctorService {
  static const String baseUrl = 'http://10.0.2.2:8888/api/doctors';

  Future<List<Doctor>> getAllDoctors() async {
    try {
      final response = await AuthenticatedHttpClient.get(Uri.parse(baseUrl));

      if (response.statusCode == 200) {
        List<dynamic> data = json.decode(response.body);
        if (data.isEmpty) {
          return [];
        }
        final doctors = data.map((json) => Doctor.fromJson(json)).toList();
        return doctors;
      } else {
        throw Exception('Failed to load doctors: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to load doctors: $e');
    }
  }

  Future<List<Map<String, dynamic>>> getDoctorsByState(String state) async {
    final response =
        await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/by-state?state=$state'));
    if (response.statusCode == 200) {
      List<dynamic> data = json.decode(response.body);
      return data.map((json) => json as Map<String, dynamic>).toList();
    } else {
      throw Exception('Failed to load doctors in state $state');
    }
  }

  Future<List<Map<String, dynamic>>> fetchDoctors() async {
    final response = await AuthenticatedHttpClient.get(Uri.parse(baseUrl));
    if (response.statusCode == 200) {
      final List<dynamic> jsonList = json.decode(response.body);
      return jsonList.map((e) => e as Map<String, dynamic>).toList();
    } else {
      throw Exception('Failed to load doctors');
    }
  }

  Future<List<Doctor>> searchDoctors(String searchTerm) async {
    final uri = Uri.parse('$baseUrl/search').replace(queryParameters: {
      'name': searchTerm,
      'specialty': searchTerm,
      'state': searchTerm,
    });

    final response = await AuthenticatedHttpClient.get(uri);

    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((e) => Doctor.fromJson(e)).toList();
    } else {
      throw Exception('Failed to search doctors');
    }
  }

  Future<Map<String, dynamic>> fetchDoctorById(int doctorId) async {
    final response = await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/doctors/$doctorId'));
    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load doctor');
    }
  }

  Future<List<Map<String, dynamic>>> fetchDoctorRatings(int doctorId) async {
    final response = await AuthenticatedHttpClient.get(
      Uri.parse('http://10.0.2.2:8888/ratings/$doctorId'),
    );
    if (response.statusCode == 200) {
      return (json.decode(response.body) as List)
          .map((e) => e as Map<String, dynamic>)
          .toList();
    } else {
      throw Exception('Failed to fetch ratings');
    }
  }

  Future<void> submitRating({
    required int doctorId,
    required int patientId,
    required int rating,
    required String feedback,
  }) async {
    final response = await AuthenticatedHttpClient.post(
      Uri.parse('http://10.0.2.2:8888/ratings'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode({
        'rating': rating,
        'feedback': feedback,
        'patientId': patientId,
        'createdAt': DateTime.now().toIso8601String(),
      }),
    );
    if (response.statusCode != 201) {
      throw Exception('Failed to submit rating');
    }
  }

  Future<Uint8List> getProfileImageUrl({required int id}) async {
    try {
      final response = await AuthenticatedHttpClient.get(
        Uri.parse('$baseUrl/$id/profile-image'),
        headers: {'Accept': 'image/*'},
      );

      if (response.statusCode == 200) {
        return response.bodyBytes;
      } else {
        throw Exception('Failed to load profile image');
      }
    } catch (e) {
      throw Exception('Failed to load profile image');
    }
  }
}
