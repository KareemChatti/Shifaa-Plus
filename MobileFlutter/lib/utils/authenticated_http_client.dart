import 'package:http/http.dart' as http;
import 'auth_token_manager.dart';
import 'dart:io'; 
import 'dart:convert';

class AuthenticatedHttpClient {

  static Future<Map<String, String>> _getAuthenticatedHeaders(Map<String, String>? headers) async {
    final token = await AuthTokenManager.getToken();
    final Map<String, String> authHeaders = {};
    if (token != null) {
      authHeaders['Authorization'] = 'Bearer $token';
    }

    if (headers != null) {
      authHeaders.addAll(headers);
    }
    return authHeaders;
  }

  static Future<http.Response> get(Uri url, {Map<String, String>? headers}) async {
    final authHeaders = await _getAuthenticatedHeaders(headers);
    return http.get(url, headers: authHeaders);
  }

  static Future<http.Response> post(Uri url, {Map<String, String>? headers, Object? body, Encoding? encoding}) async {
     final authHeaders = await _getAuthenticatedHeaders(headers);
    return http.post(url, headers: authHeaders, body: body, encoding: encoding);
  }

  static Future<http.Response> put(Uri url, {Map<String, String>? headers, Object? body, Encoding? encoding}) async {
     final authHeaders = await _getAuthenticatedHeaders(headers);
    return http.put(url, headers: authHeaders, body: body, encoding: encoding);
  }

   static Future<http.Response> delete(Uri url, {Map<String, String>? headers, Object? body, Encoding? encoding}) async {
     final authHeaders = await _getAuthenticatedHeaders(headers);
    return http.delete(url, headers: authHeaders, body: body, encoding: encoding);
  }

   static Future<http.Response> patch(Uri url, {Map<String, String>? headers, Object? body, Encoding? encoding}) async {
     final authHeaders = await _getAuthenticatedHeaders(headers);
    return http.patch(url, headers: authHeaders, body: body, encoding: encoding);
  }

   static Future<http.StreamedResponse> send(http.BaseRequest request) async {
    final token = await AuthTokenManager.getToken();
    if (token != null) {
      request.headers['Authorization'] = 'Bearer $token';
    }
    return request.send();
  }

} 