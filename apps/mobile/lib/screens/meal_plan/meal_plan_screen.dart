import 'package:flutter/material.dart';

class MealPlanScreen extends StatelessWidget {
  const MealPlanScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Meal plan')),
      body: const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.calendar_month_outlined, size: 48, color: Color(0xFFA3A3A3)),
            SizedBox(height: 12),
            Text('Plan your week', style: TextStyle(color: Color(0xFF737373))),
            SizedBox(height: 4),
            Text('Save recipes and build a weekly meal plan with a shopping list.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: Color(0xFFA3A3A3))),
          ],
        ),
      ),
    );
  }
}
