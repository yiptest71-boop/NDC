import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import '../core/constants/api_constants.dart';
import '../models/device_model.dart';
import '../models/esp32_status.dart';

class Esp32Response<T> {
  final bool success;
  final T? data;
  final ConnectionStatus status;
  final String? errorMessage;
  final int? latencyMs;

  const Esp32Response({
    required this.success,
    required this.status,
    this.data,
    this.errorMessage,
    this.latencyMs,
  });
}

class Esp32Service {
  final http.Client _client;

  Esp32Service({http.Client? client}) : _client = client ?? http.Client();

  Future<Esp32Response<Esp32Status>> fetchStatus({
    required String host,
    int port = ApiConstants.defaultPort,
    String scheme = ApiConstants.defaultScheme,
    Duration timeout = ApiConstants.defaultRequestTimeout,
    int maxRetries = ApiConstants.defaultMaxRetries,
  }) async {
    final baseUrl = ApiConstants.buildBaseUrl(host, port, scheme: scheme);
    final uri = Uri.parse('$baseUrl${ApiConstants.statusPath}');
    final sw = Stopwatch()..start();

    for (var attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        final response = await _client.get(uri).timeout(timeout);
        sw.stop();

        if (response.statusCode >= 200 && response.statusCode < 300) {
          final dynamic decoded = jsonDecode(response.body);
          if (decoded is! Map<String, dynamic>) {
            return Esp32Response(
              success: false,
              status: ConnectionStatus.unsupportedFirmware,
              errorMessage: 'ESP32 returned non-object JSON payload.',
              latencyMs: sw.elapsedMilliseconds,
            );
          }

          final parsed = Esp32Status.tryParse(decoded);
          if (parsed == null) {
            return Esp32Response(
              success: false,
              status: ConnectionStatus.unsupportedFirmware,
              errorMessage:
                  'Status payload missing required "device" or "connected" fields.',
              latencyMs: sw.elapsedMilliseconds,
            );
          }

          return Esp32Response(
            success: true,
            data: parsed,
            status: parsed.connected
                ? ConnectionStatus.connected
                : ConnectionStatus.deviceUnavailable,
            latencyMs: sw.elapsedMilliseconds,
          );
        }

        if (response.statusCode == 404 || response.statusCode == 501) {
          return Esp32Response(
            success: false,
            status: ConnectionStatus.unsupportedFirmware,
            errorMessage:
                'Endpoint ${ApiConstants.statusPath} not implemented (HTTP ${response.statusCode}).',
            latencyMs: sw.elapsedMilliseconds,
          );
        }

        if (attempt == maxRetries) {
          return Esp32Response(
            success: false,
            status: ConnectionStatus.connectionFailed,
            errorMessage: 'HTTP ${response.statusCode} from $baseUrl',
            latencyMs: sw.elapsedMilliseconds,
          );
        }
      } on TimeoutException {
        if (attempt == maxRetries) {
          return Esp32Response(
            success: false,
            status: ConnectionStatus.deviceUnavailable,
            errorMessage:
                'Request timed out after ${timeout.inMilliseconds}ms ($baseUrl).',
          );
        }
      } on SocketException catch (e) {
        if (attempt == maxRetries) {
          return Esp32Response(
            success: false,
            status: ConnectionStatus.connectionFailed,
            errorMessage: 'Network unreachable: ${e.message}',
          );
        }
      } on FormatException {
        return const Esp32Response(
          success: false,
          status: ConnectionStatus.unsupportedFirmware,
          errorMessage: 'Malformed JSON received from ESP32.',
        );
      } catch (e) {
        if (attempt == maxRetries) {
          return Esp32Response(
            success: false,
            status: ConnectionStatus.connectionFailed,
            errorMessage: 'Unexpected error: $e',
          );
        }
      }
      await Future<void>.delayed(Duration(milliseconds: 250 * (attempt + 1)));
    }

    return const Esp32Response(
      success: false,
      status: ConnectionStatus.connectionFailed,
      errorMessage: 'Connection failed after retries.',
    );
  }

  Future<Esp32Response<void>> sendLed({
    required String host,
    required int r,
    required int g,
    required int b,
    required int brightness,
    required bool power,
    int port = ApiConstants.defaultPort,
    String scheme = ApiConstants.defaultScheme,
    Duration timeout = ApiConstants.defaultRequestTimeout,
  }) {
    return _postJson(
      host: host,
      port: port,
      scheme: scheme,
      path: ApiConstants.ledPath,
      body: {
        'power': power,
        'r': r.clamp(0, 255),
        'g': g.clamp(0, 255),
        'b': b.clamp(0, 255),
        'brightness': brightness.clamp(0, 100),
      },
      timeout: timeout,
    );
  }

  Future<Esp32Response<void>> sendEffect({
    required String host,
    required String effect,
    int? speed,
    int port = ApiConstants.defaultPort,
    String scheme = ApiConstants.defaultScheme,
    Duration timeout = ApiConstants.defaultRequestTimeout,
  }) {
    return _postJson(
      host: host,
      port: port,
      scheme: scheme,
      path: ApiConstants.effectPath,
      body: {
        'effect': effect,
        if (speed != null) 'speed': speed.clamp(1, 100),
      },
      timeout: timeout,
    );
  }

  Future<Esp32Response<void>> sendScene({
    required String host,
    required String scene,
    int port = ApiConstants.defaultPort,
    String scheme = ApiConstants.defaultScheme,
    Duration timeout = ApiConstants.defaultRequestTimeout,
  }) {
    return _postJson(
      host: host,
      port: port,
      scheme: scheme,
      path: ApiConstants.scenePath,
      body: {'scene': scene},
      timeout: timeout,
    );
  }

  Future<Esp32Response<void>> testHardwareComponent({
    required String host,
    required String component,
    int port = ApiConstants.defaultPort,
    String scheme = ApiConstants.defaultScheme,
    Duration timeout = ApiConstants.defaultRequestTimeout,
  }) {
    return _postJson(
      host: host,
      port: port,
      scheme: scheme,
      path: ApiConstants.hardwareTestPath,
      body: {'component': component},
      timeout: timeout,
    );
  }

  Future<Esp32Response<void>> _postJson({
    required String host,
    required int port,
    required String scheme,
    required String path,
    required Map<String, dynamic> body,
    required Duration timeout,
  }) async {
    final baseUrl = ApiConstants.buildBaseUrl(host, port, scheme: scheme);
    final uri = Uri.parse('$baseUrl$path');
    final sw = Stopwatch()..start();

    try {
      final response = await _client
          .post(
            uri,
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode(body),
          )
          .timeout(timeout);
      sw.stop();

      if (response.statusCode >= 200 && response.statusCode < 300) {
        return Esp32Response(
          success: true,
          status: ConnectionStatus.connected,
          latencyMs: sw.elapsedMilliseconds,
        );
      }
      if (response.statusCode == 404 || response.statusCode == 501) {
        return Esp32Response(
          success: false,
          status: ConnectionStatus.unsupportedFirmware,
          errorMessage: 'Endpoint $path not supported by firmware.',
          latencyMs: sw.elapsedMilliseconds,
        );
      }
      return Esp32Response(
        success: false,
        status: ConnectionStatus.connectionFailed,
        errorMessage: 'Command rejected (HTTP ${response.statusCode}).',
        latencyMs: sw.elapsedMilliseconds,
      );
    } on TimeoutException {
      return Esp32Response(
        success: false,
        status: ConnectionStatus.deviceUnavailable,
        errorMessage: 'Command timed out after ${timeout.inMilliseconds}ms.',
      );
    } on SocketException catch (e) {
      return Esp32Response(
        success: false,
        status: ConnectionStatus.connectionFailed,
        errorMessage: 'Device disconnected during command: ${e.message}',
      );
    } catch (e) {
      return Esp32Response(
        success: false,
        status: ConnectionStatus.connectionFailed,
        errorMessage: 'Command failed: $e',
      );
    }
  }

  void dispose() {
    _client.close();
  }
}
