import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../features/audio/audio_screen.dart';
import '../features/dashboard/dashboard_screen.dart';
import '../features/devices/devices_screen.dart';
import '../features/dock/dock_screen.dart';
import '../features/lighting/lighting_screen.dart';
import '../features/settings/settings_screen.dart';
import '../services/device_manager.dart';
import '../theme/ndc_colors.dart';
import '../widgets/status_indicator.dart';

class NdcShell extends StatefulWidget {
  const NdcShell({super.key});

  @override
  State<NdcShell> createState() => _NdcShellState();
}

class _NdcShellState extends State<NdcShell> {
  int _selectedIndex = 0;

  void _navigateTo(int index) {
    setState(() => _selectedIndex = index);
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final isWide = MediaQuery.sizeOf(context).width >= 840;

    final screens = [
      DashboardScreen(onNavigate: _navigateTo),
      const LightingScreen(),
      const AudioScreen(),
      const DevicesScreen(),
      const DockScreen(),
      const SettingsScreen(),
    ];

    const destinations = [
      (label: 'Home', icon: Icons.dashboard_outlined, activeIcon: Icons.dashboard),
      (label: 'Lighting', icon: Icons.light_mode_outlined, activeIcon: Icons.light_mode),
      (label: 'Audio', icon: Icons.graphic_eq_outlined, activeIcon: Icons.graphic_eq),
      (label: 'Devices', icon: Icons.devices_other_outlined, activeIcon: Icons.devices_other),
      (label: 'Dock', icon: Icons.developer_board_outlined, activeIcon: Icons.developer_board),
      (label: 'Settings', icon: Icons.tune_outlined, activeIcon: Icons.tune),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('NDC', style: TextStyle(fontWeight: FontWeight.w700, letterSpacing: 1.0)),
            const SizedBox(width: 10),
            Text(
              destinations[_selectedIndex].label,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: StatusIndicator(status: manager.connectionStatus, compact: true),
          ),
          if (manager.activeDevice != null)
            IconButton(
              tooltip: 'Refresh connection status',
              onPressed: manager.connectionStatus.isBusy ? null : manager.refreshStatus,
              icon: const Icon(Icons.refresh),
            ),
        ],
      ),
      body: Column(
        children: [
          if (manager.lastError != null)
            Container(
              width: double.infinity,
              color: NdcColors.statusError.withValues(alpha: 0.14),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(
                children: [
                  const Icon(Icons.error_outline, size: 18, color: NdcColors.statusError),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      manager.lastError!,
                      style: const TextStyle(fontSize: 13),
                    ),
                  ),
                ],
              ),
            ),
          Expanded(
            child: Row(
              children: [
                if (isWide)
                  NavigationRail(
                    selectedIndex: _selectedIndex,
                    onDestinationSelected: _navigateTo,
                    labelType: NavigationRailLabelType.all,
                    destinations: [
                      for (final d in destinations)
                        NavigationRailDestination(
                          icon: Icon(d.icon),
                          selectedIcon: Icon(d.activeIcon),
                          label: Text(d.label),
                        ),
                    ],
                  ),
                Expanded(
                  child: IndexedStack(
                    index: _selectedIndex,
                    children: screens,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: isWide
          ? null
          : NavigationBar(
              selectedIndex: _selectedIndex,
              onDestinationSelected: _navigateTo,
              destinations: [
                for (final d in destinations)
                  NavigationDestination(
                    icon: Icon(d.icon),
                    selectedIcon: Icon(d.activeIcon),
                    label: d.label,
                  ),
              ],
            ),
    );
  }
}
