import 'package:flutter/material.dart';
import '../models/device_model.dart';
import '../theme/ndc_colors.dart';

/// Semantic status indicator that always pairs color with an explicit icon and label.
class StatusIndicator extends StatelessWidget {
  final ConnectionStatus status;
  final bool compact;

  const StatusIndicator({
    super.key,
    required this.status,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final (Color color, IconData icon) = switch (status) {
      ConnectionStatus.connected => (NdcColors.statusNominal, Icons.check_circle_outline),
      ConnectionStatus.connecting => (NdcColors.accent, Icons.sync),
      ConnectionStatus.disconnected => (NdcColors.statusOffline, Icons.link_off),
      ConnectionStatus.connectionFailed => (NdcColors.statusError, Icons.error_outline),
      ConnectionStatus.unsupportedFirmware => (NdcColors.statusWarning, Icons.warning_amber_outlined),
      ConnectionStatus.deviceUnavailable => (NdcColors.statusError, Icons.portable_wifi_off),
    };

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: compact ? 15 : 17, color: color),
        const SizedBox(width: 6),
        Text(
          status.label,
          style: TextStyle(
            fontSize: compact ? 12 : 13,
            fontWeight: FontWeight.w500,
            color: color,
          ),
        ),
      ],
    );
  }
}
