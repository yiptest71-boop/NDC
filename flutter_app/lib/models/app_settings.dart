enum AppThemePreference {
  dark('Dark (Industrial Default)'),
  light('Light'),
  system('Follow System');

  final String label;
  const AppThemePreference(this.label);

  static AppThemePreference fromString(String? value) {
    return AppThemePreference.values.firstWhere(
      (e) => e.name == value,
      orElse: () => AppThemePreference.dark,
    );
  }
}

class AppSettings {
  final AppThemePreference themePreference;
  final bool autoReconnectOnLaunch;
  final bool hapticFeedbackEnabled;
  final int requestTimeoutMs;
  final int retryCount;
  final String defaultScheme;

  const AppSettings({
    this.themePreference = AppThemePreference.dark,
    this.autoReconnectOnLaunch = false,
    this.hapticFeedbackEnabled = true,
    this.requestTimeoutMs = 4500,
    this.retryCount = 2,
    this.defaultScheme = 'http',
  });

  AppSettings copyWith({
    AppThemePreference? themePreference,
    bool? autoReconnectOnLaunch,
    bool? hapticFeedbackEnabled,
    int? requestTimeoutMs,
    int? retryCount,
    String? defaultScheme,
  }) {
    return AppSettings(
      themePreference: themePreference ?? this.themePreference,
      autoReconnectOnLaunch:
          autoReconnectOnLaunch ?? this.autoReconnectOnLaunch,
      hapticFeedbackEnabled:
          hapticFeedbackEnabled ?? this.hapticFeedbackEnabled,
      requestTimeoutMs: requestTimeoutMs ?? this.requestTimeoutMs,
      retryCount: retryCount ?? this.retryCount,
      defaultScheme: defaultScheme ?? this.defaultScheme,
    );
  }

  Map<String, dynamic> toJson() => {
        'themePreference': themePreference.name,
        'autoReconnectOnLaunch': autoReconnectOnLaunch,
        'hapticFeedbackEnabled': hapticFeedbackEnabled,
        'requestTimeoutMs': requestTimeoutMs,
        'retryCount': retryCount,
        'defaultScheme': defaultScheme,
      };

  factory AppSettings.fromJson(Map<String, dynamic> json) {
    return AppSettings(
      themePreference:
          AppThemePreference.fromString(json['themePreference']?.toString()),
      autoReconnectOnLaunch: json['autoReconnectOnLaunch'] is bool
          ? json['autoReconnectOnLaunch'] as bool
          : false,
      hapticFeedbackEnabled: json['hapticFeedbackEnabled'] is bool
          ? json['hapticFeedbackEnabled'] as bool
          : true,
      requestTimeoutMs:
          (json['requestTimeoutMs'] as num?)?.toInt().clamp(1500, 15000) ??
              4500,
      retryCount: (json['retryCount'] as num?)?.toInt().clamp(0, 5) ?? 2,
      defaultScheme: json['defaultScheme']?.toString() == 'https'
          ? 'https'
          : 'http',
    );
  }
}
