import 'package:flutter/material.dart';

/// Progressive disclosure widget for mobile — accordion/expander pattern.
/// Shows a labelled trigger; reveals child on expand. Fully accessible.
class DisclosureTile extends StatefulWidget {
  final String title;
  final int? count;
  final Widget child;
  final bool initiallyExpanded;

  const DisclosureTile({
    super.key,
    required this.title,
    required this.child,
    this.count,
    this.initiallyExpanded = false,
  });

  @override
  State<DisclosureTile> createState() => _DisclosureTileState();
}

class _DisclosureTileState extends State<DisclosureTile> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _expandAnimation;
  bool _expanded = false;

  @override
  void initState() {
    super.initState();
    _expanded   = widget.initiallyExpanded;
    _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 200));
    _expandAnimation = CurvedAnimation(parent: _controller, curve: Curves.easeInOut);
    if (_expanded) _controller.value = 1.0;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _toggle() {
    setState(() => _expanded = !_expanded);
    if (_expanded) {
      _controller.forward();
    } else {
      _controller.reverse();
    }
  }

  @override
  Widget build(BuildContext context) {
    final label = widget.count != null
        ? '${widget.title} (${widget.count})'
        : widget.title;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        InkWell(
          onTap: _toggle,
          borderRadius: BorderRadius.circular(8),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
            child: Row(
              children: [
                Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: Color(0xFF525252))),
                const Spacer(),
                AnimatedRotation(
                  turns:    _expanded ? 0.5 : 0,
                  duration: const Duration(milliseconds: 200),
                  child:    const Icon(Icons.keyboard_arrow_down, size: 18, color: Color(0xFFA3A3A3)),
                ),
              ],
            ),
          ),
        ),
        SizeTransition(
          sizeFactor:    _expandAnimation,
          axisAlignment: -1,
          child:         widget.child,
        ),
      ],
    );
  }
}
