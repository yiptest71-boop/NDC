import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/app_settings.dart';
import '../navigation/ndc_shell.dart';
import '../services/device_manager.dart';
import '../theme/ndc_theme.dart';

class NexusDockControlApp extends StatelessWidget {
  const NexusDockControlApp({super.key});

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final themeMode = switch (manager.settings.themePreference) {
      AppThemePreference.dark => ThemeMode.dark,
      AppThemePreference.light => ThemeMode.light,
      AppThemePreference.system => ThemeMode.system,
    };

    return MaterialApp(
      title: 'NDC — Nexus Dock Control',
      debugShowCheckedModeBanner: false,
      theme: NdcTheme.light(),
      darkTheme: NdcTheme.dark(),
      themeMode: themeMode,
      home: manager.initialized
          ? const NdcShell()
          : const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            ),
    );
  }
}
