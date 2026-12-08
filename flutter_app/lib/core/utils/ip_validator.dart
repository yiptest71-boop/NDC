abstract final class IpValidator {
  static final RegExp _ipv4Regex = RegExp(
    r'^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$',
  );

  static final RegExp _hostnameRegex = RegExp(
    r'^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$',
  );

  static String? validateHost(String? value) {
    final trimmed = value?.trim() ?? '';
    if (trimmed.isEmpty) {
      return 'Enter an IP address or local hostname (e.g. 192.168.4.1)';
    }
    if (trimmed.contains('://') || trimmed.contains('/')) {
      return 'Enter host only without http:// or path';
    }
    if (RegExp(r'^[\d.]+$').hasMatch(trimmed)) {
      return _ipv4Regex.hasMatch(trimmed) ? null : 'Invalid IPv4 address';
    }
    if (_hostnameRegex.hasMatch(trimmed)) {
      return null;
    }
    return 'Invalid IPv4 address or hostname';
  }

  static String? validatePort(String? value) {
    final trimmed = value?.trim() ?? '';
    if (trimmed.isEmpty) {
      return 'Enter a port (1–65535)';
    }
    final port = int.tryParse(trimmed);
    if (port == null || port < 1 || port > 65535) {
      return 'Port must be between 1 and 65535';
    }
    return null;
  }
}
