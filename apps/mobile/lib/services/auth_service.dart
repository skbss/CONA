import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';

import 'api_service.dart';
import 'storage_service.dart';

class AuthNotifier extends StateNotifier<AuthState> {
  final ApiService _api;
  final StorageService _storage;
  final GoogleSignIn _googleSignIn;

  AuthNotifier({required ApiService api, required StorageService storage})
      : _api = api,
        _storage = storage,
        _googleSignIn = GoogleSignIn(scopes: ['email', 'profile']),
        super(const AuthState.loading()) {
    _initialize();
  }

  Future<void> _initialize() async {
    final token = await _storage.getAccessToken();
    state = token != null ? const AuthState.authenticated() : const AuthState.unauthenticated();
  }

  Future<void> signInWithGoogle() async {
    state = const AuthState.loading();
    try {
      final account = await _googleSignIn.signIn();
      if (account == null) {
        state = const AuthState.unauthenticated();
        return;
      }

      final auth    = await account.authentication;
      final idToken = auth.idToken;
      if (idToken == null) throw Exception('No ID token from Google');

      // Never trust the frontend payload — send to backend for server-side verification
      final response = await _api.post('/api/auth/google', {'idToken': idToken});
      final data = response['data'] as Map<String, dynamic>;

      await _storage.saveTokens(
        accessToken:  data['accessToken'] as String,
        refreshToken: data['refreshToken'] as String,
      );

      state = const AuthState.authenticated();
    } catch (_) {
      state = const AuthState.unauthenticated();
      rethrow;
    }
  }

  Future<void> signOut() async {
    try {
      await _api.post('/api/auth/logout', {});
    } finally {
      await _storage.clearAll();
      await _googleSignIn.signOut();
      state = const AuthState.unauthenticated();
    }
  }
}

class AuthState {
  final AuthStatus status;
  const AuthState._(this.status);
  const AuthState.loading()        : this._(AuthStatus.loading);
  const AuthState.authenticated()  : this._(AuthStatus.authenticated);
  const AuthState.unauthenticated(): this._(AuthStatus.unauthenticated);

  bool get isLoggedIn => status == AuthStatus.authenticated;
  bool get isLoading  => status == AuthStatus.loading;
}

enum AuthStatus { loading, authenticated, unauthenticated }

final authNotifierProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(
    api:     ref.watch(apiServiceProvider),
    storage: ref.watch(storageServiceProvider),
  );
});
