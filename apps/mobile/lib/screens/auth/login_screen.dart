import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../services/auth_service.dart';

class LoginScreen extends ConsumerWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authNotifierProvider);

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('CONA', style: TextStyle(fontSize: 40, fontWeight: FontWeight.w700, color: Color(0xFF16A34A))),
              const SizedBox(height: 8),
              const Text(
                'Culinary Optimization & Nutrition Analysis',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: Color(0xFF737373)),
              ),
              const SizedBox(height: 64),

              FilledButton.icon(
                onPressed: auth.isLoading ? null : () async {
                  try {
                    await ref.read(authNotifierProvider.notifier).signInWithGoogle();
                    if (context.mounted) context.go('/analyze');
                  } catch (e) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Sign in failed: ${e.toString()}')),
                      );
                    }
                  }
                },
                icon: auth.isLoading
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.login),
                label: Text(auth.isLoading ? 'Signing in…' : 'Continue with Google'),
                style: FilledButton.styleFrom(
                  minimumSize: const Size(double.infinity, 56),
                ),
              ),

              const SizedBox(height: 16),
              TextButton(
                onPressed: () => context.go('/analyze'),
                child: const Text('Continue without an account', style: TextStyle(color: Color(0xFF737373))),
              ),

              const Spacer(),
              const Text(
                'Recommendations are informational only and not a substitute for professional medical or dietitian advice.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11, color: Color(0xFFA3A3A3)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
