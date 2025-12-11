import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/medicalhistory.dart';
import '../utils/authenticated_http_client.dart';

class MedicalHistoryService {
  static const String baseUrl = 'http://10.0.2.2:8888/api/medical-history';

  Future<List<MedicalHistory>> getMedicalHistoryForPatient(
      int patientId) async {
    final response =
        await AuthenticatedHttpClient.get(Uri.parse('$baseUrl/all/patient/$patientId'));
    if (response.statusCode == 200) {
      Map<String, dynamic> data = json.decode(response.body);
      if (data['histories'] != null && data['histories'] is List) {
        List historyList = data['histories'];
        return historyList.map((e) => MedicalHistory.fromJson(e)).toList();
      } else {
        return []; 
      }
    } else {
      throw Exception('Failed to load medical history');
    }
  }

}
