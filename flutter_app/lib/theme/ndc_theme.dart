import 'package:flutter/material.dart';
import 'ndc_colors.dart';
import 'ndc_spacing.dart';
import 'ndc_typography.dart';

abstract final class NdcTheme {
  static ThemeData dark() {
    final scheme = ColorScheme.dark(
      primary: NdcColors.accent,
      onPrimary: Colors.white,
      secondary: NdcColors.accentMuted,
      onSecondary: Colors.white,
      surface: NdcColors.darkSurface,
      onSurface: NdcColors.darkTextPrimary,
      surfaceContainerHighest: NdcColors.darkSurfaceElevated,
      outline: NdcColors.darkBorder,
      error: NdcColors.statusError,
      onError: Colors.white,
    );

    return _buildTheme(
      brightness: Brightness.dark,
      scheme: scheme,
      scaffoldBg: NdcColors.darkBackground,
      surface: NdcColors.darkSurface,
      surfaceElevated: NdcColors.darkSurfaceElevated,
      border: NdcColors.darkBorder,
      textPrimary: NdcColors.darkTextPrimary,
      textSecondary: NdcColors.darkTextSecondary,
    );
  }

  static ThemeData light() {
    final scheme = ColorScheme.light(
      primary: NdcColors.accent,
      onPrimary: Colors.white,
      secondary: NdcColors.accentMuted,
      onSecondary: Colors.white,
      surface: NdcColors.lightSurface,
      onSurface: NdcColors.lightTextPrimary,
      surfaceContainerHighest: NdcColors.lightSurfaceElevated,
      outline: NdcColors.lightBorder,
      error: NdcColors.statusError,
      onError: Colors.white,
    );

    return _buildTheme(
      brightness: Brightness.light,
      scheme: scheme,
      scaffoldBg: NdcColors.lightBackground,
      surface: NdcColors.lightSurface,
      surfaceElevated: NdcColors.lightSurfaceElevated,
      border: NdcColors.lightBorder,
      textPrimary: NdcColors.lightTextPrimary,
      textSecondary: NdcColors.lightTextSecondary,
    );
  }

  static ThemeData _buildTheme({
    required Brightness brightness,
    required ColorScheme scheme,
    required Color scaffoldBg,
    required Color surface,
    required Color surfaceElevated,
    required Color border,
    required Color textPrimary,
    required Color textSecondary,
  }) {
    final textTheme = NdcTypography.buildTextTheme(textPrimary, textSecondary);

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffoldBg,
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        shape: Border(bottom: BorderSide(color: border, width: 1)),
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(NdcSpacing.radiusMd),
          side: BorderSide(color: border, width: 1),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: border,
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surfaceElevated,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          borderSide: BorderSide(color: border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          borderSide: BorderSide(color: border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          borderSide: const BorderSide(color: NdcColors.accent, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          borderSide: const BorderSide(color: NdcColors.statusError),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(88, NdcSpacing.minTouchTarget),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(88, NdcSpacing.minTouchTarget),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          side: BorderSide(color: border),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
          ),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        indicatorColor: brightness == Brightness.dark
            ? NdcColors.accentSubtleDark
            : NdcColors.accentSubtleLight,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        height: 68,
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: NdcColors.accent,
        inactiveTrackColor: border,
        thumbColor: NdcColors.accent,
        overlayColor: NdcColors.accent.withValues(alpha: 0.16),
        trackHeight: 4,
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return Colors.white;
          return textSecondary;
        }),
        trackColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return NdcColors.accent;
          return surfaceElevated;
        }),
      ),
    );
  }
}
