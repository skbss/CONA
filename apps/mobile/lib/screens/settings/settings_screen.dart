import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../services/auth_service.dart';
import '../../widgets/disclosure_tile.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Basic settings — immediately visible
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.person_outline),
                  title: const Text('Health profile'),
                  subtitle: const Text('Edit your dietary style, goals, and allergies'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/onboarding'),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  secondary: const Icon(Icons.tune_outlined),
                  title: const Text('Personalized recommendations'),
                  subtitle: const Text('Uses your health profile'),
                  value:     true,
                  onChanged: (_) {},
                ),
                const Divider(height: 1),
                SwitchListTile(
                  secondary: const Icon(Icons.analytics_outlined),
                  title: const Text('Analytics participation'),
                  subtitle: const Text('De-identified · never sold'),
                  value:     false,
                  onChanged: (_) {},
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Advanced settings — progressive disclosure
          Card(
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: DisclosureTile(
                title: 'Advanced settings',
                count: 2,
                child: Column(
                  children: [
                    ListTile(
                      leading: const Icon(Icons.download_outlined),
                      title: const Text('Export my data'),
                      subtitle: const Text('Download a JSON copy of your data'),
                      onTap: () {},
                    ),
                    ListTile(
                      leading: const Icon(Icons.delete_outline, color: Color(0xFFF43F5E)),
                      title: const Text('Delete my account', style: TextStyle(color: Color(0xFFF43F5E))),
                      subtitle: const Text('Permanently removes all your data'),
                      onTap: () => _confirmDelete(context),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 24),

          FilledButton(
            onPressed: () async {
              await ref.read(authNotifierProvider.notifier).signOut();
              if (context.mounted) context.go('/login');
            },
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFF5F5F5), foregroundColor: const Color(0xFF525252)),
            child: const Text('Sign out'),
          ),
          const SizedBox(height: 16),
          const Text(
            'Recommendations are informational only and not a substitute for professional medical or dietitian advice.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 11, color: Color(0xFFA3A3A3)),
          ),
        ],
      ),
    );
  }

  void _confirmDelete(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete account?'),
        content: const Text('This permanently removes all your data, including your health profile, saved recipes, and meal plans. This cannot be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          TextButton(
            onPressed: () { Navigator.pop(ctx); /* TODO: call DELETE /api/me */ },
            style: TextButton.styleFrom(foregroundColor: const Color(0xFFF43F5E)),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }
}
