import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import '../utils/storage_service.dart';
import '../utils/xp_service.dart';
import '../models/models.dart';

class WidgetService {
  static const MethodChannel _channel = MethodChannel('com.lianlema/widget');

  static Future<void> updateWidget() async {
    if (!Platform.isIOS) {
      return;
    }

    try {
      final storage = await StorageService.getInstance();
      final data = _buildWidgetData(storage);
      final jsonStr = jsonEncode(data);
      await _channel.invokeMethod('updateWidget', {'data': jsonStr});
    } catch (e) {
      debugPrint('[WidgetService] Failed to update widget: $e');
    }
  }

  static Map<String, dynamic> _buildWidgetData(StorageService storage) {
    final antiVision = storage.getAntiVision();
    final userStats = storage.getUserStats();
    final dailyLevers = storage.getDailyLevers();
    final monthlyBoss = storage.getMonthlyBoss();
    final checkIns = storage.getCheckIns();
    final today = DateTime.now();

    final todayCheckIn = checkIns.firstWhere(
      (c) {
        final d = c.date;
        return d.year == today.year && d.month == today.month && d.day == today.day;
      },
      orElse: () => CheckIn(date: DateTime.now(), leverIds: []),
    );

    final todayLevers = dailyLevers.asMap().entries.map((entry) {
      final index = entry.key;
      final lever = entry.value;
      final content = lever['plan'] ?? '';
      final leverId = '$index';
      final isCompleted = todayCheckIn.leverIds.contains(leverId);
      return {
        'id': 'lever_$index',
        'content': content.isEmpty ? '杠杆 ${index + 1}' : content,
        'isCompleted': isCompleted,
      };
    }).toList();

    final completedCount = todayLevers.where((l) => l['isCompleted'] as bool).length;

    final now = DateTime.now();
    final lastUpdated = '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}';

    return {
      'antiVision': antiVision.isEmpty ? '我不想成为一个每天抱怨却不行动、推卸责任、安于现状的人。' : antiVision,
      'antiVisionCore': _extractCoreSentence(antiVision),
      'streak': userStats.streak,
      'todayLevers': todayLevers,
      'monthlyBoss': monthlyBoss != null
          ? {
              'content': monthlyBoss.content,
              'hp': monthlyBoss.hp,
              'totalDays': monthlyBoss.totalDays,
            }
          : null,
      'level': XpService.calculateLevel(userStats.totalXP),
      'todayCompleted': completedCount,
      'todayTotal': todayLevers.length,
      'lastUpdated': lastUpdated,
    };
  }

  static String _extractCoreSentence(String fullText) {
    if (fullText.isEmpty) {
      return '每天抱怨却不行动的人';
    }
    final sentences = fullText.split(RegExp(r'[。！？\n]')).where((s) => s.trim().isNotEmpty).toList();
    if (sentences.isEmpty) return fullText;
    return sentences.first.trim().length > 20
        ? sentences.first.trim()
        : sentences.take(2).join('，');
  }
}
