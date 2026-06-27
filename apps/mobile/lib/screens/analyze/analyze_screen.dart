import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../widgets/disclosure_tile.dart';

class AnalyzeScreen extends ConsumerStatefulWidget {
  const AnalyzeScreen({super.key});

  @override
  ConsumerState<AnalyzeScreen> createState() => _AnalyzeScreenState();
}

class _AnalyzeScreenState extends ConsumerState<AnalyzeScreen> {
  final _controller = TextEditingController();
  final List<_IngredientEntry> _ingredients = [];
  String _mode = 'nutrition';
  bool _loading = false;

  void _addIngredient() {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    setState(() {
      _ingredients.add(_IngredientEntry(name: text));
      _controller.clear();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('What\'s in your kitchen?')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Quick-add — the primary / simple path
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Add ingredients', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
                  const SizedBox(height: 12),

                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _controller,
                          maxLength:  128,
                          decoration: const InputDecoration(
                            hintText:        'e.g. spinach, chicken, turmeric…',
                            counterText:     '',
                            contentPadding:  EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          ),
                          onSubmitted: (_) => _addIngredient(),
                          textInputAction: TextInputAction.done,
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(onPressed: _addIngredient, child: const Text('Add')),
                    ],
                  ),

                  if (_ingredients.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    ..._ingredients.map((ing) => _IngredientTile(
                      entry: ing,
                      onRemove: () => setState(() => _ingredients.remove(ing)),
                    )),
                  ],

                  // Advanced options — bottom sheet for progressive disclosure on mobile
                  const SizedBox(height: 8),
                  DisclosureTile(
                    title: 'Advanced options',
                    count: 2,
                    child: Padding(
                      padding: const EdgeInsets.only(top: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Optimization mode', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: Color(0xFF525252))),
                          const SizedBox(height: 8),
                          SegmentedButton<String>(
                            segments: const [
                              ButtonSegment(value: 'nutrition', label: Text('Optimize nutrition', style: TextStyle(fontSize: 12))),
                              ButtonSegment(value: 'comfort',   label: Text('Comfort & familiar', style: TextStyle(fontSize: 12))),
                            ],
                            selected: {_mode},
                            onSelectionChanged: (v) => setState(() => _mode = v.first),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: _ingredients.isEmpty || _loading ? null : _analyze,
                    style: FilledButton.styleFrom(minimumSize: const Size(double.infinity, 52)),
                    child: _loading
                        ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Text('Analyze ${_ingredients.length} ingredient${_ingredients.length == 1 ? '' : 's'}'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _analyze() async {
    setState(() => _loading = true);
    // TODO: call API service for analysis + recommendations
    await Future.delayed(const Duration(seconds: 1));
    setState(() => _loading = false);
  }
}

class _IngredientEntry {
  final String name;
  int quantity;
  String unit;
  String form;

  _IngredientEntry({required this.name, this.quantity = 100, this.unit = 'g', this.form = 'raw'});
}

class _IngredientTile extends StatelessWidget {
  final _IngredientEntry entry;
  final VoidCallback onRemove;

  const _IngredientTile({required this.entry, required this.onRemove});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      dense:    true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 0),
      title:    Text(entry.name, style: const TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text('${entry.quantity}${entry.unit} · ${entry.form}',
          style: const TextStyle(fontSize: 12, color: Color(0xFF737373))),
      trailing: IconButton(
        icon:    const Icon(Icons.close, size: 18),
        onPressed: onRemove,
        tooltip: 'Remove ${entry.name}',
      ),
    );
  }
}
