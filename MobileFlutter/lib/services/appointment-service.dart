import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/appointment.dart';
import '../models/doctor.dart';
import '../utils/authenticated_http_client.dart';

class AppointmentService {
  static const String baseUrl = 'http://10.0.2.2:8888/api/appointments';

  Future<List<Appointment>> getAppointmentsForPatient(int patientId) async {
    try {
      final response = await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/patient/$patientId'));

      if (response.statusCode == 200) {
        List data = json.decode(response.body);
        final appointments = data.map((e) => Appointment.fromJson(e)).toList();
        return appointments;
      } else {
        throw Exception('Failed to load appointments: ${response.statusCode}');
      }
    } catch (e, stackTrace) {
      throw Exception('Failed to load appointments: $e');
    }
  }

  Future<void> cancelAppointment(int patientId, int doctorId) async {
    final response = await AuthenticatedHttpClient.delete(
        Uri.parse('$baseUrl/patient/$patientId/doctor/$doctorId'));

    if (response.statusCode == 200) {
    } else {
      throw Exception('Failed to cancel appointment');
    }
  }

  Future<List<AvailableSlot>> getAvailableSlots(int doctorId) async {
    final response = await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/available/$doctorId'));
    if (response.statusCode == 200) {
      List<dynamic> data = json.decode(response.body);
      return data.map((item) => AvailableSlot.fromJson(item)).toList();
    } else {
      throw Exception('Failed to load available slots');
    }
  }

  Future<void> bookAppointment(Appointment appointment) async {
    try {
      final response = await AuthenticatedHttpClient.post(
        Uri.parse('$baseUrl/book'),
        headers: <String, String>{
          'Content-Type': 'application/json',
        },
        body: json.encode(appointment.toJson()),
      );


      if (response.statusCode == 200 || response.statusCode == 201) {
        return;
      } else {
        final errorData = json.decode(response.body);
        final errorMessage =
            errorData['message'] ?? 'Failed to book appointment';
        throw Exception(errorMessage);
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> rescheduleAppointment(
      int patientId, int doctorId, Map<String, dynamic> data) async {
    try {
      final response = await AuthenticatedHttpClient.put(
        Uri.parse('$baseUrl/patient/$patientId/doctor/$doctorId'),
        headers: <String, String>{
          'Content-Type': 'application/json',
        },
        body: json.encode({
          'newDate': data['date'],
          'newTime': data['time'],
          'appointment': {
            'status': data['status'],
            'isReturningPatient': data['isReturningPatient'],
            'description': data['description'],
            'doctorId': doctorId,
            'patientId': patientId,
            'id': data['id']
          }
        }),
      );


      if (response.statusCode == 200 || response.statusCode == 201) {
        return;
      } else {
        final errorData = json.decode(response.body);
        final errorMessage =
            errorData['message'] ?? 'Failed to reschedule appointment';
        throw Exception(errorMessage);
      }
    } catch (e) {
      rethrow;
    }
  }
}
