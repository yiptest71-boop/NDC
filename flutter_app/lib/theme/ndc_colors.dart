import 'package:flutter/material.dart';

/// Industrial Minimalism + Subtle Futurism color palette.
/// Graphite and dark slate surfaces with muted steel-blue accents.
abstract final class NdcColors {
  // Dark Mode Palette (Primary)
  static const Color darkBackground = Color(0xFF0B0E14);
  static const Color darkSurface = Color(0xFF121721);
  static const Color darkSurfaceElevated = Color(0xFF19202D);
  static const Color darkBorder = Color(0xFF263042);
  static const Color darkTextPrimary = Color(0xFFE6EAF2);
  static const Color darkTextSecondary = Color(0xFF94A3B8);
  static const Color darkTextMuted = Color(0xFF64748B);

  // Light Mode Palette (Architecture Ready)
  static const Color lightBackground = Color(0xFFF3F5F8);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceElevated = Color(0xFFE9EEF5);
  static const Color lightBorder = Color(0xFFD5DCE6);
  static const Color lightTextPrimary = Color(0xFF111827);
  static const Color lightTextSecondary = Color(0xFF475569);
  static const Color lightTextMuted = Color(0xFF64748B);

  // Muted Steel-Blue Accent (10% accent budget)
  static const Color accent = Color(0xFF5B8DEF);
  static const Color accentMuted = Color(0xFF3E68BA);
  static const Color accentSubtleDark = Color(0xFF1A2842);
  static const Color accentSubtleLight = Color(0xFFE3ECFC);

  // Semantic State Colors (Always paired with explicit text/icon)
  static const Color statusNominal = Color(0xFF34A874);
  static const Color statusWarning = Color(0xFFD98E2B);
  static const Color statusError = Color(0xFFD65353);
  static const Color statusOffline = Color(0xFF64748B);
}
