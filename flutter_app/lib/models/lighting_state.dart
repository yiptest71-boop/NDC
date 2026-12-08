enum LightingEffect {
  solid('solid', 'Static', false),
  breathing('breathing', 'Breathing', true),
  colourCycle('colour_cycle', 'Colour Cycle', true),
  chaser('chaser', 'Chaser', true);

  final String apiValue;
  final String label;
  final bool supportsSpeed;

  const LightingEffect(this.apiValue, this.label, this.supportsSpeed);

  static LightingEffect fromApi(String? value) {
    return LightingEffect.values.firstWhere(
      (e) => e.apiValue == value || e.name == value,
      orElse: () => LightingEffect.solid,
    );
  }
}

enum LightingScene {
  focus('focus', 'Focus', 138, 175, 200, 75),
  relax('relax', 'Relax', 214, 152, 92, 50),
  movie('movie', 'Movie', 72, 102, 160, 30);

  final String apiValue;
  final String label;
  final int r;
  final int g;
  final int b;
  final int brightness;

  const LightingScene(
    this.apiValue,
    this.label,
    this.r,
    this.g,
    this.b,
    this.brightness,
  );
}

class SavedColorPreset {
  final String id;
  final String name;
  final int r;
  final int g;
  final int b;

  const SavedColorPreset({
    required this.id,
    required this.name,
    required this.r,
    required this.g,
    required this.b,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'r': r,
        'g': g,
        'b': b,
      };

  factory SavedColorPreset.fromJson(Map<String, dynamic> json) {
    return SavedColorPreset(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Preset',
      r: (json['r'] as num?)?.toInt().clamp(0, 255) ?? 91,
      g: (json['g'] as num?)?.toInt().clamp(0, 255) ?? 141,
      b: (json['b'] as num?)?.toInt().clamp(0, 255) ?? 239,
    );
  }
}

class CustomScene {
  final String id;
  final String name;
  final int r;
  final int g;
  final int b;
  final int brightness;
  final LightingEffect effect;

  const CustomScene({
    required this.id,
    required this.name,
    required this.r,
    required this.g,
    required this.b,
    required this.brightness,
    required this.effect,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'r': r,
        'g': g,
        'b': b,
        'brightness': brightness,
        'effect': effect.apiValue,
      };

  factory CustomScene.fromJson(Map<String, dynamic> json) {
    return CustomScene(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Custom Scene',
      r: (json['r'] as num?)?.toInt().clamp(0, 255) ?? 91,
      g: (json['g'] as num?)?.toInt().clamp(0, 255) ?? 141,
      b: (json['b'] as num?)?.toInt().clamp(0, 255) ?? 239,
      brightness: (json['brightness'] as num?)?.toInt().clamp(0, 100) ?? 65,
      effect: LightingEffect.fromApi(json['effect']?.toString()),
    );
  }
}
