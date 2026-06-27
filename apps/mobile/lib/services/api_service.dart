import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'storage_service.dart';

class ApiService {
  final Dio _dio;
  final StorageService _storage;
  late final VoidCallback _onUnauthorized;

  ApiService({required StorageService storage, required String baseUrl})
      : _storage = storage,
        _dio = Dio(BaseOptions(
          baseUrl:        baseUrl,
          connectTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 30),
          headers:        {'Content-Type': 'application/json'},
        )) {
    _dio.interceptors.add(_AuthInterceptor(storage: _storage, onUnauthorized: _handleUnauthorized));
    if (kDebugMode) {
      _dio.interceptors.add(LogInterceptor(requestBody: false, responseBody: false));
    }
  }

  void setUnauthorizedCallback(VoidCallback callback) {
    _onUnauthorized = callback;
  }

  void _handleUnauthorized() => _onUnauthorized();

  Future<Map<String, dynamic>> post(String path, Map<String, dynamic> body) async {
    final response = await _dio.post<Map<String, dynamic>>(path, data: body);
    return response.data ?? {};
  }

  Future<Map<String, dynamic>> get(String path, {Map<String, dynamic>? queryParams}) async {
    final response = await _dio.get<Map<String, dynamic>>(path, queryParameters: queryParams);
    return response.data ?? {};
  }

  Future<Map<String, dynamic>> put(String path, Map<String, dynamic> body) async {
    final response = await _dio.put<Map<String, dynamic>>(path, data: body);
    return response.data ?? {};
  }

  Future<void> delete(String path) async {
    await _dio.delete<void>(path);
  }
}

class _AuthInterceptor extends Interceptor {
  final StorageService _storage;
  final VoidCallback _onUnauthorized;

  _AuthInterceptor({required StorageService storage, required VoidCallback onUnauthorized})
      : _storage = storage,
        _onUnauthorized = onUnauthorized;

  @override
  Future<void> onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await _storage.getAccessToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401) {
      await _storage.clearAll();
      _onUnauthorized();
    }
    handler.next(err);
  }
}

final apiServiceProvider = Provider<ApiService>((ref) {
  const baseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'https://api.cona.app');
  final storage = ref.watch(storageServiceProvider);
  return ApiService(storage: storage, baseUrl: baseUrl);
});
