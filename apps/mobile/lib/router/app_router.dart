import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../services/auth_service.dart';
import '../screens/home/home_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/onboarding/onboarding_screen.dart';
import '../screens/analyze/analyze_screen.dart';
import '../screens/recipes/saved_recipes_screen.dart';
import '../screens/meal_plan/meal_plan_screen.dart';
import '../screens/household/household_screen.dart';
import '../screens/settings/settings_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authNotifierProvider);

  return GoRouter(
    initialLocation: '/analyze',
    redirect: (context, state) {
      final isLoggedIn  = authState.isLoggedIn;
      final isLoading   = authState.isLoading;
      final isAuthRoute = state.matchedLocation.startsWith('/login') ||
          state.matchedLocation.startsWith('/onboarding');
      final isPrivate   = state.matchedLocation.startsWith('/saved') ||
          state.matchedLocation.startsWith('/meal-plan') ||
          state.matchedLocation.startsWith('/household') ||
          state.matchedLocation.startsWith('/settings');

      if (isLoading) return null;
      if (!isLoggedIn && isPrivate) return '/login?from=${Uri.encodeComponent(state.uri.toString())}';
      if (isLoggedIn && isAuthRoute && !state.matchedLocation.startsWith('/onboarding')) return '/analyze';
      return null;
    },
    routes: [
      GoRoute(path: '/login',      builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
      ShellRoute(
        builder: (context, state, child) => HomeScreen(child: child),
        routes: [
          GoRoute(path: '/analyze',   builder: (_, __) => const AnalyzeScreen()),
          GoRoute(path: '/saved',     builder: (_, __) => const SavedRecipesScreen()),
          GoRoute(path: '/meal-plan', builder: (_, __) => const MealPlanScreen()),
          GoRoute(path: '/household', builder: (_, __) => const HouseholdScreen()),
          GoRoute(path: '/settings',  builder: (_, __) => const SettingsScreen()),
        ],
      ),
    ],
  );
});
