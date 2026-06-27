import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class HomeScreen extends StatelessWidget {
  final Widget child;
  const HomeScreen({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;

    return Scaffold(
      body: child,
      bottomNavigationBar: SafeArea(
        child: NavigationBar(
          selectedIndex: _indexFor(location),
          onDestinationSelected: (i) {
            const routes = ['/analyze', '/saved', '/meal-plan', '/household'];
            context.go(routes[i]);
          },
          destinations: const [
            NavigationDestination(icon: Icon(Icons.science_outlined),  selectedIcon: Icon(Icons.science),  label: 'Analyze'),
            NavigationDestination(icon: Icon(Icons.bookmark_outline),  selectedIcon: Icon(Icons.bookmark), label: 'Saved'),
            NavigationDestination(icon: Icon(Icons.calendar_month_outlined), selectedIcon: Icon(Icons.calendar_month), label: 'Meal plan'),
            NavigationDestination(icon: Icon(Icons.group_outlined),    selectedIcon: Icon(Icons.group),    label: 'Household'),
          ],
        ),
      ),
    );
  }

  int _indexFor(String location) {
    if (location.startsWith('/saved'))     return 1;
    if (location.startsWith('/meal-plan')) return 2;
    if (location.startsWith('/household')) return 3;
    return 0;
  }
}
