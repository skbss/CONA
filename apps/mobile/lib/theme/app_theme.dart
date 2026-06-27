import 'package:flutter/material.dart';

class AppTheme {
  static const primaryGreen = Color(0xFF22C55E);
  static const primaryDark  = Color(0xFF15803D);
  static const teal         = Color(0xFF0D9488);
  static const neutral900   = Color(0xFF171717);
  static const neutral500   = Color(0xFF737373);
  static const neutral200   = Color(0xFFE5E5E5);
  static const neutral50    = Color(0xFFFAFAFA);
  static const amber        = Color(0xFFF59E0B);
  static const rose         = Color(0xFFF43F5E);

  static ThemeData light() {
    return ThemeData(
      useMaterial3:       true,
      fontFamily:         'Inter',
      scaffoldBackgroundColor: neutral50,
      colorScheme: ColorScheme.fromSeed(
        seedColor:   primaryGreen,
        primary:     primaryGreen,
        secondary:   teal,
        error:       rose,
        surface:     Colors.white,
        background:  neutral50,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        foregroundColor: neutral900,
        elevation:       0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color:        Colors.white,
        elevation:    0,
        shape:        RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side:         const BorderSide(color: neutral200),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor:  primaryGreen,
          foregroundColor:  Colors.white,
          shape:            RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          padding:          const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          textStyle:        const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: neutral500,
          side:            const BorderSide(color: neutral200),
          shape:           RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          padding:         const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          textStyle:       const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide:   const BorderSide(color: neutral200),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide:   const BorderSide(color: neutral200),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide:   const BorderSide(color: primaryGreen, width: 1.5),
        ),
        filled:      true,
        fillColor:   Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: neutral50,
        selectedColor:   const Color(0xFFDCFCE7),
        shape:           RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
        labelStyle:      const TextStyle(fontFamily: 'Inter', fontSize: 12),
        side:            const BorderSide(color: neutral200),
      ),
    );
  }
}
