abstract final class ApiConstants {
  static const String defaultHost = '192.168.4.1';
  static const int defaultPort = 80;
  static const String defaultScheme = 'http';

  static const String statusPath = '/api/status';
  static const String ledPath = '/api/led';
  static const String effectPath = '/api/effect';
  static const String scenePath = '/api/scene';
  static const String hardwareTestPath = '/api/hardware/test';

  static const Duration defaultConnectTimeout = Duration(seconds: 4);
  static const Duration defaultRequestTimeout = Duration(seconds: 5);
  static const int defaultMaxRetries = 2;

  static String buildBaseUrl(String host, int port, {String scheme = defaultScheme}) {
    final cleanHost = host.trim();
    if ((scheme == 'http' && port == 80) || (scheme == 'https' && port == 443)) {
      return '$scheme://$cleanHost';
    }
    return '$scheme://$cleanHost:$port';
  }
}
