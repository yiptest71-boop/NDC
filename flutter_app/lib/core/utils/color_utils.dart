import 'package:flutter/material.dart';

abstract final class ColorUtils {
  static String toHex(int r, int g, int b) {
    final rc = r.clamp(0, 255).toRadixString(16).padLeft(2, '0');
    final gc = g.clamp(0, 255).toRadixString(16).padLeft(2, '0');
    final bc = b.clamp(0, 255).toRadixString(16).padLeft(2, '0');
    return '#${(rc + gc + bc).toUpperCase()}';
  }

  static ({int r, int g, int b})? parseHex(String input) {
    var cleaned = input.trim().toUpperCase();
    if (cleaned.startsWith('#')) {
      cleaned = cleaned.substring(1);
    }
    if (cleaned.length != 6 || !RegExp(r'^[0-9A-F]{6}$').hasMatch(cleaned)) {
      return null;
    }
    final r = int.parse(cleaned.substring(0, 2), radix: 16);
    final g = int.parse(cleaned.substring(2, 4), radix: 16);
    final b = int.parse(cleaned.substring(4, 6), radix: 16);
    return (r: r, g: g, b: b);
  }

  static Color fromRgb(int r, int g, int b) {
    return Color.fromARGB(255, r.clamp(0, 255), g.clamp(0, 255), b.clamp(0, 255));
  }
}
