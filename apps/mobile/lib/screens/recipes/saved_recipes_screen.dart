import 'package:flutter/material.dart';

class SavedRecipesScreen extends StatelessWidget {
  const SavedRecipesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Saved recipes')),
      body: const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.bookmark_outline, size: 48, color: Color(0xFFA3A3A3)),
            SizedBox(height: 12),
            Text('No saved recipes yet', style: TextStyle(color: Color(0xFF737373))),
            SizedBox(height: 4),
            Text('Recipes you save from the Analyze tab will appear here.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: Color(0xFFA3A3A3))),
          ],
        ),
      ),
    );
  }
}
