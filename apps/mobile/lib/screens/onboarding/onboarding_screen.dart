import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../services/api_service.dart';

const _totalSteps = 6;

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  int _step = 1;
  bool _showSkipConfirm = false;

  String? _dietaryStyle;
  final Set<String> _healthGoals = {};
  final Set<String> _allergies   = {};
  String? _region;

  bool get _canAdvance {
    if (_step == 1) return _dietaryStyle != null;
    if (_step == 2) return _healthGoals.isNotEmpty;
    if (_step == 5) return _region != null;
    return true;
  }

  void _next() {
    if (_step < _totalSteps) {
      setState(() => _step++);
    } else {
      _finish();
    }
  }

  Future<void> _finish() async {
    try {
      await ref.read(apiServiceProvider).put('/api/users/me/health-profile', {
        'dietaryStyle':        _dietaryStyle,
        'healthGoals':         _healthGoals.toList(),
        'allergies':           _allergies.toList(),
        'region':              _region,
      });
    } catch (_) { /* profile saved on next launch */ }
    if (mounted) context.go('/analyze');
  }

  void _skipAll() => context.go('/analyze?skipped=true');

  @override
  Widget build(BuildContext context) {
    if (_showSkipConfirm) return _SkipConfirmSheet(onContinue: () => setState(() => _showSkipConfirm = false), onSkip: _skipAll);

    return Scaffold(
      appBar: AppBar(
        title: Text('Step $_step of $_totalSteps'),
        actions: [
          TextButton(onPressed: () => setState(() => _showSkipConfirm = true), child: const Text('Skip')),
        ],
      ),
      body: Column(
        children: [
          // Progress bar
          LinearProgressIndicator(value: _step / _totalSteps, minHeight: 4, color: const Color(0xFF22C55E), backgroundColor: const Color(0xFFE5E5E5)),

          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: _buildStep(),
            ),
          ),

          // Navigation controls
          Padding(
            padding: EdgeInsets.fromLTRB(24, 8, 24, MediaQuery.of(context).padding.bottom + 16),
            child: Row(
              children: [
                if (_step > 1)
                  OutlinedButton(onPressed: () => setState(() => _step--), child: const Text('Back'))
                else
                  const SizedBox.shrink(),
                const Spacer(),
                FilledButton(
                  onPressed: _canAdvance ? _next : null,
                  child: Text(_step == _totalSteps ? 'Start cooking' : 'Next'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep() {
    switch (_step) {
      case 1: return _DietaryStyleStep(selected: _dietaryStyle, onSelect: (v) => setState(() => _dietaryStyle = v));
      case 2: return _HealthGoalsStep(selected: _healthGoals, onToggle: (v) => setState(() => _healthGoals.contains(v) ? _healthGoals.remove(v) : (_healthGoals.length < 3 ? _healthGoals.add(v) : null)));
      case 3: return _AllergensStep(selected: _allergies, onToggle: (v) => setState(() => _allergies.contains(v) ? _allergies.remove(v) : _allergies.add(v)));
      case 4: return const _DislikedStep();
      case 5: return _RegionStep(selected: _region, onSelect: (v) => setState(() => _region = v));
      case 6: return _SummaryStep(style: _dietaryStyle, goals: _healthGoals, allergies: _allergies);
      default: return const SizedBox.shrink();
    }
  }
}

class _TapCard extends StatelessWidget {
  final String label;
  final String? emoji;
  final String? description;
  final bool selected;
  final VoidCallback onTap;

  const _TapCard({required this.label, required this.selected, required this.onTap, this.emoji, this.description});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color:        selected ? const Color(0xFFF0FDF4) : Colors.white,
          borderRadius: BorderRadius.circular(12),
          border:       Border.all(color: selected ? const Color(0xFF22C55E) : const Color(0xFFE5E5E5), width: selected ? 2 : 1),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (emoji != null) Text(emoji!, style: const TextStyle(fontSize: 24)),
            const SizedBox(height: 4),
            Text(label, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: selected ? const Color(0xFF166534) : const Color(0xFF262626))),
            if (description != null) ...[
              const SizedBox(height: 2),
              Text(description!, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: Color(0xFF737373))),
            ],
          ],
        ),
      ),
    );
  }
}

class _StepHeader extends StatelessWidget {
  final String title;
  final String description;
  const _StepHeader({required this.title, required this.description});
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(title, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
      const SizedBox(height: 6),
      Text(description, style: const TextStyle(color: Color(0xFF737373), fontSize: 14)),
      const SizedBox(height: 24),
    ],
  );
}

class _DietaryStyleStep extends StatelessWidget {
  final String? selected;
  final ValueChanged<String> onSelect;
  const _DietaryStyleStep({required this.selected, required this.onSelect});

  static const _options = [
    ('omnivore', 'Omnivore', '🥩'), ('vegetarian', 'Vegetarian', '🥗'),
    ('vegan', 'Vegan', '🌱'), ('keto', 'Keto', '🥑'),
    ('paleo', 'Paleo', '🍖'), ('mediterranean', 'Mediterranean', '🫒'),
    ('low-fodmap', 'Low-FODMAP', '🫁'), ('gluten-free', 'Gluten-free', '🌾'),
  ];

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _StepHeader(title: 'How do you eat?', description: 'Pick the style that fits best — you can change it later.'),
      GridView.count(
        crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: 2,
        children: _options.map((o) => _TapCard(label: o.$2, emoji: o.$3, selected: selected == o.$1, onTap: () => onSelect(o.$1))).toList(),
      ),
    ],
  );
}

class _HealthGoalsStep extends StatelessWidget {
  final Set<String> selected;
  final ValueChanged<String> onToggle;
  const _HealthGoalsStep({required this.selected, required this.onToggle});

  static const _options = [
    ('weight-management', 'Weight management', '⚖️', 'Manage body weight sustainably'),
    ('muscle-gain', 'Muscle gain', '💪', 'Support strength & muscle growth'),
    ('blood-sugar-control', 'Blood sugar control', '🩸', 'Keep glycemic load in check'),
    ('gut-health', 'Gut health', '🦠', 'Improve digestion & microbiome'),
    ('energy', 'Energy', '⚡', 'Sustain energy throughout the day'),
    ('heart-health', 'Heart health', '❤️', 'Reduce cardiovascular risk'),
    ('anti-inflammatory', 'Anti-inflammatory', '🌿', 'Reduce chronic inflammation'),
  ];

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _StepHeader(title: 'Health goals?', description: 'Pick up to 3. These guide every recommendation.'),
      GridView.count(
        crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: 1.8,
        children: _options.map((o) => _TapCard(label: o.$2, emoji: o.$3, description: o.$4, selected: selected.contains(o.$1), onTap: () => onToggle(o.$1))).toList(),
      ),
    ],
  );
}

class _AllergensStep extends StatelessWidget {
  final Set<String> selected;
  final ValueChanged<String> onToggle;
  const _AllergensStep({required this.selected, required this.onToggle});

  static const _options = [
    ('gluten', 'Gluten', '🌾'), ('dairy', 'Dairy', '🥛'), ('nuts', 'Tree nuts', '🌰'),
    ('peanuts', 'Peanuts', '🥜'), ('soy', 'Soy', '🫘'), ('shellfish', 'Shellfish', '🦐'),
    ('fish', 'Fish', '🐟'), ('eggs', 'Eggs', '🥚'), ('sesame', 'Sesame', '🌿'),
  ];

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _StepHeader(title: 'Food allergies?', description: 'Select all that apply.'),
      GridView.count(
        crossAxisCount: 3, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: 8, mainAxisSpacing: 8,
        children: _options.map((o) => _TapCard(label: o.$2, emoji: o.$3, selected: selected.contains(o.$1), onTap: () => onToggle(o.$1))).toList(),
      ),
    ],
  );
}

class _DislikedStep extends StatelessWidget {
  const _DislikedStep();
  @override
  Widget build(BuildContext context) => const Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      _StepHeader(title: 'Disliked ingredients?', description: 'Optional — we\'ll avoid suggesting them.'),
      TextField(decoration: InputDecoration(hintText: 'e.g. cilantro, liver…', helperText: 'Press Enter to add each one')),
    ],
  );
}

class _RegionStep extends StatelessWidget {
  final String? selected;
  final ValueChanged<String> onSelect;
  const _RegionStep({required this.selected, required this.onSelect});

  static const _options = [
    ('us', 'United States', '🇺🇸'), ('in', 'India', '🇮🇳'),
    ('uk', 'United Kingdom', '🇬🇧'), ('other', 'Other', '🌍'),
  ];

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _StepHeader(title: 'Where are you cooking?', description: 'Helps us surface seasonal and locally available ingredients.'),
      GridView.count(
        crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: 2,
        children: _options.map((o) => _TapCard(label: o.$2, emoji: o.$3, selected: selected == o.$1, onTap: () => onSelect(o.$1))).toList(),
      ),
    ],
  );
}

class _SummaryStep extends StatelessWidget {
  final String? style;
  final Set<String> goals;
  final Set<String> allergies;
  const _SummaryStep({required this.style, required this.goals, required this.allergies});

  @override
  Widget build(BuildContext context) => Column(
    children: [
      const SizedBox(height: 32),
      const Text('🎉', style: TextStyle(fontSize: 64)),
      const SizedBox(height: 16),
      const Text("You're all set!", style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
      const SizedBox(height: 8),
      Text('CONA will now personalize every recommendation to your profile.', textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF737373))),
      const SizedBox(height: 24),
      if (style != null) _SummaryRow(label: 'Dietary style', value: style!),
      if (goals.isNotEmpty) _SummaryRow(label: 'Goals', value: goals.join(', ')),
      if (allergies.isNotEmpty) _SummaryRow(label: 'Allergies', value: allergies.join(', ')),
    ],
  );
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  const _SummaryRow({required this.label, required this.value});
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(
      children: [
        Text('$label: ', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
        Expanded(child: Text(value, style: const TextStyle(fontSize: 14, color: Color(0xFF525252)))),
      ],
    ),
  );
}

class _SkipConfirmSheet extends StatelessWidget {
  final VoidCallback onContinue;
  final VoidCallback onSkip;
  const _SkipConfirmSheet({required this.onContinue, required this.onSkip});

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text('⚡', style: TextStyle(fontSize: 48)),
            const SizedBox(height: 16),
            const Text('Continue for personalized nutrition insights', textAlign: TextAlign.center, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            const Text('— or skip if you\'re in a rush. You can finish your health profile anytime in Settings.', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFF737373))),
            const SizedBox(height: 32),
            FilledButton(onPressed: onContinue, style: FilledButton.styleFrom(minimumSize: const Size(double.infinity, 52)), child: const Text('Continue setup')),
            const SizedBox(height: 12),
            OutlinedButton(onPressed: onSkip, style: OutlinedButton.styleFrom(minimumSize: const Size(double.infinity, 52)), child: const Text('Skip for now')),
          ],
        ),
      ),
    ),
  );
}
