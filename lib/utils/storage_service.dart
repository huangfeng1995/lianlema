import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';
import '../models/pet_models.dart';
import '../models/behavior_models.dart';
import 'date_utils.dart' as app_date;

class StorageService {
  static StorageService? _instance;
  late SharedPreferences _prefs;

  /// 清理文本中的无效 Unicode 字符，防止出现「�」问号框
  static String sanitizeText(String text) {
    return text
        .replaceAll(RegExp(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]'), '')
        .replaceAll('\uFFFD', '~')
        .replaceAll('\u{FFFD}', '~')
        .trim();
  }

  StorageService._();

  /// 重置单例（用于数据清除后重新初始化）
  static void resetInstance() {
    _instance = null;
  }

  static Future<StorageService> getInstance() async {
    if (_instance == null) {
      _instance = StorageService._();
      await _instance!._init();
    }
    return _instance!;
  }

  Future<void> _init() async {
    const maxRetries = 3;
    Object? lastError;

    for (int attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        _prefs = await SharedPreferences.getInstance();
        return;
      } catch (e) {
        lastError = e;
        debugPrint('SharedPreferences init attempt $attempt failed: $e');
        if (attempt < maxRetries) {
          // 重试前等待一小段时间
          await Future.delayed(Duration(milliseconds: 100 * attempt));
        }
      }
    }

    // 所有重试都失败了，尝试使用 mock values 作为最后的手段
    debugPrint('SharedPreferences all retries failed, using mock values: $lastError');
    SharedPreferences.setMockInitialValues({});
    try {
      _prefs = await SharedPreferences.getInstance();
    } catch (e) {
      debugPrint('SharedPreferences mock also failed: $e');
      rethrow;
    }
  }

  void debugPrint(String msg) {
    // ignore: avoid_print
    print('[StorageService] $msg');
  }

  // 存储键
  static const String _keyOnboardingComplete = 'onboarding_complete';
  static const String _keyUserStats = 'user_stats';
  static const String _keyAntiVision = 'anti_vision';
  static const String _keyVision = 'vision';
  static const String _keyYearGoal = 'year_goal';
  static const String _keyMonthlyBoss = 'monthly_boss';
  static const String _keyDailyLevers = 'daily_levers';
  static const String _keyDailyActions = 'daily_actions';
  static const String _keyConstraints = 'constraints';
  static const String _keyCheckIns = 'check_ins';
  static const String _keyBadges = 'badges';
  static const String _keyBadgeUnlockedAt = 'badge_unlocked_at';
  static const String _keyMinimalMode = 'minimal_mode';
  static const String _keyTemptingBundling = 'tempting_bundling';
  static const String _keyLastReviewMonth = 'last_review_month';
  static const String _keyAnnualIdentity = 'annual_identity';
  static const String _keyDarkMode = 'dark_mode';
  static const String _keyStreakRemedyUsedMonths = 'streak_remedy_used_months'; // 用过的补救月份
  static const String _keyReminderHour = 'reminder_hour';
  static const String _keyReminderMinute = 'reminder_minute';
  static const String _keyNotificationsEnabled = 'notifications_enabled';
  static const String _keyFocusReminders = 'focus_reminders'; // 专注时段提醒
  static const String _keyPetMoodState = 'pet_mood_state'; // 宠物心情状态
  static const String _keyPetMemories = 'pet_memories'; // 宠物记忆
  static const String _keyPetSoul = 'pet_soul'; // 宠物人格
  static const String _keyPetPreferences = 'pet_preferences'; // 宠物偏好
  static const String _keyPetName = 'pet_name'; // 宠物名字
  static const String _keyPushWeights = 'push_weights'; // 推送类型权重
  static const String _keyPetAdoptDate = 'pet_adopt_date'; // 宠物领养日期
  static const String _keyPetCoins = 'pet_coins'; // 宠物币余额
  static const String _keyPetCoinTransactions = 'pet_coin_transactions'; // 宠物币交易记录
  static const String _keyPetOwnedItems = 'pet_owned_items'; // 已拥有物品
  static const String _keyEquippedCostume = 'equipped_costume'; // 当前穿戴外观
  static const String _keyEquippedDecorations = 'equipped_decorations'; // 当前家居装饰
  static const String _keyPetType = 'pet_type'; // 宠物类型 id
  static const String _keyPetAppearanceLevel = 'pet_appearance_level'; // 外观等级 1-5
  static const String _keyPetMoodValue = 'pet_mood_value'; // 心情数值 0-100
  static const String _keyLastMoodUpdate = 'last_mood_update'; // 上次心情更新时间
  static const String _keyPetPersonality = 'pet_personality'; // 大五人格
  static const String _keyPetUnallocatedPoints = 'pet_unallocated_points'; // 未分配属性点
  static const String _keyPetPersonalityLevel = 'pet_personality_level'; // 性格等级
  static const String _keyPetLastLevelUpdateDays = 'pet_last_level_update_days'; // 上次更新等级时的累计打卡天数
  static const String _keyEncouragementRecords = 'encouragement_records'; // 激励记录
  static const String _keyEncouragementStats = 'encouragement_stats'; // 激励有效性统计
  static const String _keyAutonomySignals = 'autonomy_signals'; // 自主感信号
  static const String _keyConversationHistory = 'conversation_history'; // 对话历史
  static const String _keyHistorySummary = 'history_summary'; // 对话历史摘要
  static const String _keyPetIntimacy = 'pet_intimacy'; // 亲密度 0-100
  static const String _keyLastIntimacyUpdate = 'last_intimacy_update'; // 上次互动时间
  static const String _keyPetMemoryHighlights = 'pet_memory_highlights';
  static const String _keyLastPushShowDate = 'last_push_show_date'; // 上次显示推送的日期
  static const String _keyLastCheckInDate = 'last_check_in_date'; // 上次打卡日期
  static const String _keyPushShowCountToday = 'push_show_count_today'; // 今天显示推送的次数
  static const String _keyLastPushShowTime = 'last_push_show_time'; // 上次显示推送的时间
  static const String _keyModelStatusPrefix = 'model_status_';
  static const String _keyModelPathPrefix = 'model_path_';
  static const String _keyCurrentModelType = 'current_model_type';
  static const String _keyDailyMomentPrefix = 'daily_moment_';
  static const String _keyWeeklyReviewPrefix = 'weekly_review_';
  static const String _keyYearlyReviewPrefix = 'yearly_review_';
  static const String _keyBehaviorReports = 'behavior_reports'; // 行为分析报告列表
  static const String _keyLastAnalyticsWeek = 'last_analytics_week'; // 上次分析的周

  // ====== 宠物名字 ======
  static const String defaultPetName = '炭炭';

  Future<void> savePetName(String name) async {
    // 限制最大10个字符
    final trimmed = name.length > 10 ? name.substring(0, 10) : name;
    await _prefs.setString(_keyPetName, trimmed);
  }

  String getPetName() {
    return _prefs.getString(_keyPetName) ?? defaultPetName;
  }

  // ====== 宠物领养日期 ======
  Future<void> savePetAdoptDate(DateTime date) async {
    await _prefs.setString(_keyPetAdoptDate, date.toIso8601String());
  }

  DateTime? getPetAdoptDate() {
    final str = _prefs.getString(_keyPetAdoptDate);
    if (str == null) return null;
    return DateTime.tryParse(str);
  }

  // ====== 宠物币余额 ======
  int getPetCoins() {
    return _prefs.getInt(_keyPetCoins) ?? 50; // 默认50
  }

  Future<void> savePetCoins(int amount) async {
    await _prefs.setInt(_keyPetCoins, amount);
  }

  // ====== 宠物币交易记录 ======
  List<PetCoinTransaction> getPetCoinTransactions() {
    final str = _prefs.getString(_keyPetCoinTransactions);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return PetCoinTransaction.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<PetCoinTransaction>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getPetCoinTransactions decode error: $e');
    }
    return [];
  }

  Future<void> addPetCoinTransaction(PetCoinTransaction tx) async {
    final txs = getPetCoinTransactions();
    txs.add(tx);
    // 最多保留200条记录
    if (txs.length > 200) {
      txs.removeRange(0, txs.length - 200);
    }
    final list = txs.map((t) => t.toJson()).toList();
    await _prefs.setString(_keyPetCoinTransactions, jsonEncode(list));
  }

  /// 增减宠物币并记录交易
  Future<void> addPetCoins(int amount, PetCoinReason reason) async {
    final current = getPetCoins();
    final newAmount = current + amount;
    await savePetCoins(newAmount);
    final tx = PetCoinTransaction(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      amount: amount,
      reason: reason,
      createdAt: DateTime.now(),
    );
    await addPetCoinTransaction(tx);
  }

  // ====== 宠物背包物品 ======
  List<PetOwnedItem> getPetOwnedItems() {
    final str = _prefs.getString(_keyPetOwnedItems);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return PetOwnedItem.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<PetOwnedItem>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getPetOwnedItems decode error: $e');
    }
    return [];
  }

  Future<void> savePetOwnedItems(List<PetOwnedItem> items) async {
    final list = items.map((i) => i.toJson()).toList();
    await _prefs.setString(_keyPetOwnedItems, jsonEncode(list));
  }

  Future<void> addPetOwnedItem(PetOwnedItem item) async {
    final items = getPetOwnedItems();
    // 防止重复添加
    if (!items.any((i) => i.itemId == item.itemId)) {
      items.add(item);
      await savePetOwnedItems(items);
    }
  }

  Future<void> removePetOwnedItem(String itemId) async {
    final items = getPetOwnedItems();
    items.removeWhere((i) => i.itemId == itemId);
    await savePetOwnedItems(items);
  }

  // ====== 穿戴外观 ======
  String? getEquippedCostume() {
    return _prefs.getString(_keyEquippedCostume);
  }

  Future<void> saveEquippedCostume(String? costumeId) async {
    if (costumeId == null) {
      await _prefs.remove(_keyEquippedCostume);
    } else {
      await _prefs.setString(_keyEquippedCostume, costumeId);
    }
  }

  // ====== 家居装饰 ======
  List<String> getEquippedDecorations() {
    final str = _prefs.getString(_keyEquippedDecorations);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.whereType<String>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getEquippedDecorations decode error: $e');
    }
    return [];
  }

  Future<void> saveEquippedDecorations(List<String> decorationIds) async {
    await _prefs.setString(_keyEquippedDecorations, jsonEncode(decorationIds));
  }

  // ====== 宠物类型 ======
  Future<void> savePetType(String type) async {
    await _prefs.setString(_keyPetType, type);
  }

  String getPetType() {
    return _prefs.getString(_keyPetType) ?? 'fox';
  }

  // ====== 本地模型状态 ======
  int? getModelStatus(int modelTypeIndex) {
    return _prefs.getInt('$_keyModelStatusPrefix$modelTypeIndex');
  }

  Future<void> setModelStatus(int modelTypeIndex, int statusIndex) async {
    await _prefs.setInt('$_keyModelStatusPrefix$modelTypeIndex', statusIndex);
  }

  Future<void> deleteModelStatus(int modelTypeIndex) async {
    await _prefs.remove('$_keyModelStatusPrefix$modelTypeIndex');
  }

  String? getModelLocalPath(int modelTypeIndex) {
    return _prefs.getString('$_keyModelPathPrefix$modelTypeIndex');
  }

  Future<void> setModelLocalPath(int modelTypeIndex, String path) async {
    await _prefs.setString('$_keyModelPathPrefix$modelTypeIndex', path);
  }

  int? getCurrentModelType() {
    return _prefs.getInt(_keyCurrentModelType);
  }

  Future<void> setCurrentModelType(int typeIndex) async {
    await _prefs.setInt(_keyCurrentModelType, typeIndex);
  }

  /// 清除宠物相关数据（用于重置）
  Future<void> clearPetData() async {
    await _prefs.remove(_keyPetAdoptDate);
    await _prefs.remove(_keyPetType);
    await _prefs.remove(_keyPetName);
  }

  // ====== 外观等级 ======
  Future<void> savePetAppearanceLevel(int level) async {
    await _prefs.setInt(_keyPetAppearanceLevel, level);
  }

  int getPetAppearanceLevel() {
    return _prefs.getInt(_keyPetAppearanceLevel) ?? 1;
  }

  // ====== 心情数值 ======
  int getPetMoodValue() {
    return _prefs.getInt(_keyPetMoodValue) ?? 50; // 默认50
  }

  Future<void> savePetMoodValue(int value) async {
    await _prefs.setInt(_keyPetMoodValue, value.clamp(0, 100));
    await _prefs.setString(_keyLastMoodUpdate, DateTime.now().toIso8601String());
  }

  /// 获取当前心情值（自动计算衰减）
  /// 心情每小时衰减 2 点，上限100，最低10
  int getCurrentMoodValue() {
    final lastUpdateStr = _prefs.getString(_keyLastMoodUpdate);
    final lastUpdate = lastUpdateStr != null
        ? DateTime.parse(lastUpdateStr)
        : DateTime.now();

    final storedMood = _prefs.getInt(_keyPetMoodValue) ?? 50;

    // 计算小时数
    final hoursPassed = DateTime.now().difference(lastUpdate).inHours;

    if (hoursPassed <= 0) return storedMood;

    // 每小时衰减 2 点心情（最低到 10）
    final decay = (hoursPassed * 2).clamp(0, storedMood - 10);

    return (storedMood - decay).clamp(10, 100);
  }

  /// 获取心情衰减速率描述
  String getMoodDecayDescription() {
    final lastUpdateStr = _prefs.getString(_keyLastMoodUpdate);
    if (lastUpdateStr == null) return '';

    final lastUpdate = DateTime.parse(lastUpdateStr);
    final hoursPassed = DateTime.now().difference(lastUpdate).inHours;

    if (hoursPassed == 0) return '';
    if (hoursPassed < 24) return '${hoursPassed}小时没互动了';
    return '${(hoursPassed / 24).floor()}天没互动了';
  }

  // ====== 大五人格 ======
  Future<void> savePetPersonality(PetPersonality personality) async {
    await _prefs.setString(_keyPetPersonality, jsonEncode(personality.toJson()));
  }

  PetPersonality getPetPersonality() {
    final str = _prefs.getString(_keyPetPersonality);
    if (str == null) return PetPersonality.random();
    try {
      return PetPersonality.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getPetPersonality decode error: $e');
      return PetPersonality.random();
    }
  }

  // ====== 性格等级和加点 ======
  static int calculatePersonalityLevel(int totalDays) {
    if (totalDays >= 365) return 10;
    if (totalDays >= 270) return 9;
    if (totalDays >= 180) return 8;
    if (totalDays >= 100) return 7;
    if (totalDays >= 60) return 6;
    if (totalDays >= 30) return 5;
    if (totalDays >= 15) return 4;
    if (totalDays >= 7) return 3;
    if (totalDays >= 3) return 2;
    return 1;
  }

  int getPetPersonalityLevel() {
    return _prefs.getInt(_keyPetPersonalityLevel) ?? 1;
  }

  Future<void> savePetPersonalityLevel(int level) async {
    await _prefs.setInt(_keyPetPersonalityLevel, level);
  }

  int getPetUnallocatedPoints() {
    return _prefs.getInt(_keyPetUnallocatedPoints) ?? 0;
  }

  Future<void> savePetUnallocatedPoints(int points) async {
    await _prefs.setInt(_keyPetUnallocatedPoints, points);
  }

  Future<void> addTraitUpgradePoints(int amount) async {
    final current = getPetUnallocatedPoints();
    await savePetUnallocatedPoints(current + amount);
  }

  Future<bool> allocateTraitPoint(String traitKey) async {
    final currentPoints = getPetUnallocatedPoints();
    if (currentPoints <= 0) return false;

    final personality = getPetPersonality();
    Map<String, int> traits = {
      'openness': personality.openness,
      'conscientiousness': personality.conscientiousness,
      'extraversion': personality.extraversion,
      'agreeableness': personality.agreeableness,
      'neuroticism': personality.neuroticism,
    };

    if (!traits.containsKey(traitKey)) return false;
    if (traits[traitKey]! >= 10) return false; // 上限10分

    traits[traitKey] = traits[traitKey]! + 1;

    final newPersonality = PetPersonality(
      openness: traits['openness']!,
      conscientiousness: traits['conscientiousness']!,
      extraversion: traits['extraversion']!,
      agreeableness: traits['agreeableness']!,
      neuroticism: traits['neuroticism']!,
    );

    await savePetPersonality(newPersonality);
    await savePetUnallocatedPoints(currentPoints - 1);
    return true;
  }

  /// 检查并升级性格等级（打卡后调用）
  Future<int?> updatePersonalityLevelFromStreak(int totalDays) async {
    final lastUpdateDays = _prefs.getInt(_keyPetLastLevelUpdateDays) ?? 0;
    if (totalDays <= lastUpdateDays) return null;

    final currentLevel = getPetPersonalityLevel();
    final newLevel = calculatePersonalityLevel(totalDays);

    if (newLevel > currentLevel) {
      final pointsToAdd = newLevel - currentLevel;
      await savePetPersonalityLevel(newLevel);
      await addTraitUpgradePoints(pointsToAdd);
      await _prefs.setInt(_keyPetLastLevelUpdateDays, totalDays);
      return pointsToAdd;
    }
    return null;
  }

  /// 消耗宠物币（余额不足时抛出异常）
  Future<void> spendPetCoins(int amount, PetCoinReason reason) async {
    if (amount <= 0) return;
    final current = getPetCoins();
    if (current < amount) {
      throw Exception('宠物币余额不足：需要 $amount，当前 $current');
    }
    await addPetCoins(-amount, reason);
  }

  /// 判断宠物是否处于蛋阶段（累计打卡 < 3天，对应进化阶段1）
  bool isInEggPhase() {
    final stats = getUserStats();
    return stats.totalCheckIns < 3;
  }

  // ====== 宠物记忆（反思机制） ======
  Future<void> savePetMemories(List<PetMemory> memories) async {
    // 过滤掉已过期的记忆
    final valid = memories.where((m) => !m.isExpired).toList();
    final list = valid.map((m) => m.toJson()).toList();
    await _prefs.setString(_keyPetMemories, jsonEncode(list));
  }

  List<PetMemory> getPetMemories() {
    final str = _prefs.getString(_keyPetMemories);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return PetMemory.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<PetMemory>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getPetMemories decode error: $e');
    }
    return [];
  }

  Future<void> addPetMemory(PetMemory memory) async {
    final memories = getPetMemories();
    memories.add(memory);
    // 非永久记忆最多保留100条（防止无限增长）
    final nonPermanent = memories.where((m) => !m.isPermanent).toList();
    if (nonPermanent.length > 100) {
      // 移除最旧的非永久记忆
      final toRemove = nonPermanent.length - 100;
      final toRemoveIds = nonPermanent.take(toRemove).map((m) => m.id).toSet();
      memories.removeWhere((m) => !m.isPermanent && toRemoveIds.contains(m.id));
    }
    await savePetMemories(memories);
  }

  Future<void> removePetMemory(String memoryId) async {
    final memories = getPetMemories();
    memories.removeWhere((m) => m.id == memoryId);
    await savePetMemories(memories);
  }

  // ====== 宠物人格 ======
  Future<void> savePetSoul(PetSoul soul) async {
    await _prefs.setString(_keyPetSoul, jsonEncode(soul.toJson()));
  }

  PetSoul getPetSoul() {
    final str = _prefs.getString(_keyPetSoul);
    if (str == null) return PetSoul.defaultSoul();
    try {
      return PetSoul.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getPetSoul decode error: $e');
      return PetSoul.defaultSoul();
    }
  }

  /// 根据宠物类型获取性格描述（与 pet_service 保持一致）
  String _getPetPersonalityFromType(String type) {
    const personalities = {
      'fox': '是一只活泼热情的小火苗精灵',
      'wolf': '是一只充满激情的小狼崽',
      'rabbit': '是一只温柔可爱的小兔子',
      'deer': '是一只治愈陪伴的小鹿',
      'hedgehog': '是一只耐心成长的小刺猬',
      'bird': '是一只温暖绽放的小鸟',
      'squirrel': '是一只行动力超强的小松鼠',
      'raccoon': '是一只专注效率的小浣熊',
      'bear': '是一只稳定坚持的小熊',
      'penguin': '是一只踏实可靠的小企鹅',
      'owl': '是一只自由智慧的小猫头鹰',
      'koala': '是一只慵懒治愈的小考拉',
      'panda': '是一只冷静理智的小熊猫',
      'butterfly': '是一只梦想激励的小蝴蝶',
      'blackcat': '是一只神秘优雅的小黑猫',
    };
    return personalities[type] ?? '是一只活泼热情的小火苗精灵';
  }

  /// 根据性格类型获取说话风格
  String _getPetSpeakingStyleFromPersonality(String personality) {
    const styles = {
      'warm': '像朋友一样简短、有温度。偶尔轻松活泼，但不过度。',
      'driven': '充满激情，像啦啦队长一样给你打气，行动力强。',
      'gentle': '温柔细腻，说话轻声细语，像知心朋友。',
      'healing': '治愈温暖，像午后阳光一样舒服，让人安心。',
      'patient': '慢节奏，有耐心，不催你，陪你一点点进步。',
      'cheerful': '活泼开朗，叽叽喳喳，充满阳光和正能量。',
      'active': '干脆利落，行动派，直接给你推动。',
      'focused': '简洁高效，不说废话，专注目标。',
      'steady': '稳重踏实，语气平和，给人安全感。',
      'reliable': '踏实可靠，话不多但每句都实在。',
      'wise': '睿智沉稳，偶尔来点小哲理，但不说教。',
      'lazy': '慢悠悠，懒洋洋，软乎乎的语气。',
      'calm': '冷静理智，客观分析，情绪稳定。',
      'dreamy': '梦幻浪漫，语气轻盈，爱用比喻。',
      'mysterious': '神秘优雅，话不多但引人深思。',
    };
    return styles[personality] ?? '像朋友一样简短、有温度。';
  }

  /// 根据性格类型获取默认语气
  String _getPetDefaultToneFromPersonality(String personality) {
    const tones = {
      'warm': 'casual',
      'driven': 'playful',
      'gentle': 'casual',
      'healing': 'casual',
      'patient': 'casual',
      'cheerful': 'playful',
      'active': 'casual',
      'focused': 'professional',
      'steady': 'casual',
      'reliable': 'professional',
      'wise': 'professional',
      'lazy': 'casual',
      'calm': 'professional',
      'dreamy': 'casual',
      'mysterious': 'professional',
    };
    return tones[personality] ?? 'casual';
  }

  // ===== 推送权重 ======
  /// 获取各推送类型的当前权重
  Map<int, double> getPushWeights() {
    final str = _prefs.getString(_keyPushWeights);
    if (str == null) return {};
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is Map) {
        final map = decoded.cast<String, dynamic>();
        final result = <int, double>{};
        for (final entry in map.entries) {
          final key = int.tryParse(entry.key);
          final value = entry.value is num ? (entry.value as num).toDouble() : null;
          if (key != null && value != null) {
            result[key] = value;
          }
        }
        return result;
      }
    } catch (e) {
      debugPrint('[StorageService] getPushWeights decode error: $e');
    }
    return {};
  }

  Future<void> savePushWeights(Map<int, double> weights) async {
    final str = jsonEncode(weights.map((k, v) => MapEntry(k.toString(), v)));
    await _prefs.setString(_keyPushWeights, str);
  }

  // ====== 宠物偏好 ======
  Future<void> savePetPreferences(PetPreferences prefs) async {
    await _prefs.setString(_keyPetPreferences, jsonEncode(prefs.toJson()));
  }

  PetPreferences getPetPreferences() {
    final str = _prefs.getString(_keyPetPreferences);
    if (str == null) return PetPreferences.defaultPrefs();
    try {
      return PetPreferences.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getPetPreferences decode error: $e');
      return PetPreferences.defaultPrefs();
    }
  }

  // ====== 宠物心情 ======
  Future<void> savePetMoodState(PetMoodState state) async {
    await _prefs.setString(_keyPetMoodState, jsonEncode(state.toJson()));
  }

  PetMoodState getPetMoodState() {
    final str = _prefs.getString(_keyPetMoodState);
    if (str == null) return PetMoodState.initial();
    try {
      return PetMoodState.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getPetMoodState decode error: $e');
      return PetMoodState.initial();
    }
  }

  // ====== 激励有效性记录 ======
  Future<void> saveEncouragementRecords(List<EncouragementRecord> records) async {
    final list = records.map((r) => r.toJson()).toList();
    await _prefs.setString(_keyEncouragementRecords, jsonEncode(list));
  }

  List<EncouragementRecord> getEncouragementRecords() {
    final str = _prefs.getString(_keyEncouragementRecords);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return EncouragementRecord.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<EncouragementRecord>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getEncouragementRecords decode error: $e');
    }
    return [];
  }

  Future<void> saveEncouragementStats(Map<int, EncouragementStats> stats) async {
    final map = stats.map((k, v) => MapEntry(k.toString(), v.toJson()));
    await _prefs.setString(_keyEncouragementStats, jsonEncode(map));
  }

  Map<int, EncouragementStats> getEncouragementStats() {
    final str = _prefs.getString(_keyEncouragementStats);
    if (str == null) return {};
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is Map) {
        final map = decoded.cast<String, dynamic>();
        final result = <int, EncouragementStats>{};
        for (final entry in map.entries) {
          final key = int.tryParse(entry.key);
          if (key != null && entry.value is Map) {
            result[key] = EncouragementStats.fromJson(entry.value as Map<String, dynamic>);
          }
        }
        return result;
      }
    } catch (e) {
      debugPrint('[StorageService] getEncouragementStats decode error: $e');
    }
    return {};
  }

  // ====== 自主感信号 ======
  Future<void> saveAutonomySignals(AutonomySignals signals) async {
    await _prefs.setString(_keyAutonomySignals, jsonEncode(signals.toJson()));
  }

  AutonomySignals getAutonomySignals() {
    final str = _prefs.getString(_keyAutonomySignals);
    if (str == null) return const AutonomySignals();
    try {
      return AutonomySignals.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getAutonomySignals decode error: $e');
      return const AutonomySignals();
    }
  }

  // ====== 对话历史 ======
  Future<void> saveConversationHistory(List<Map<String, String>> history) async {
    await _prefs.setString(_keyConversationHistory, jsonEncode(history));
  }

  List<Map<String, String>> getConversationHistory() {
    final str = _prefs.getString(_keyConversationHistory);
    if (str == null) return [];
    final List decoded = jsonDecode(str) as List;
    return decoded.map((e) => Map<String, String>.from(e as Map)).toList();
  }

  // ====== 对话历史摘要 ======
  Future<void> saveHistorySummary(String summary) async {
    await _prefs.setString(_keyHistorySummary, summary);
  }

  String getHistorySummary() {
    return _prefs.getString(_keyHistorySummary) ?? '';
  }

  // ====== 宠物记忆亮点 ======
  /// 获取宠物记忆亮点列表
  List<PetMemoryHighlight> getPetMemoryHighlights() {
    final str = _prefs.getString(_keyPetMemoryHighlights);
    if (str == null) return [];
    final list = jsonDecode(str) as List;
    return list.map((e) => PetMemoryHighlight.fromJson(e)).toList();
  }

  /// 添加宠物记忆亮点（同类只添加一次）
  Future<void> addPetMemoryHighlight(PetMemoryHighlight highlight) async {
    final list = getPetMemoryHighlights();
    // 检查是否已存在同类记忆
    if (list.any((m) => m.type == highlight.type)) return;
    list.add(highlight);
    await _prefs.setString(
      _keyPetMemoryHighlights,
      jsonEncode(list.map((e) => e.toJson()).toList()),
    );
  }

  /// 检查并添加首次打卡记忆
  Future<void> checkAndAddFirstCheckInMemory(int totalCheckIns) async {
    if (totalCheckIns == 1) {
      await addPetMemoryHighlight(PetMemoryHighlight(
        id: 'first_checkin_${DateTime.now().millisecondsSinceEpoch}',
        title: '第一次打卡',
        emoji: '🎯',
        createdAt: DateTime.now(),
        type: 'checkin',
      ));
    }
  }

  /// 检查并添加连续打卡记忆
  Future<void> checkAndAddStreakMemory(int streak) async {
    if (streak == 7) {
      await addPetMemoryHighlight(PetMemoryHighlight(
        id: 'streak_7_${DateTime.now().millisecondsSinceEpoch}',
        title: '连续打卡7天',
        emoji: '🔥',
        createdAt: DateTime.now(),
        type: 'milestone',
      ));
    } else if (streak == 30) {
      await addPetMemoryHighlight(PetMemoryHighlight(
        id: 'streak_30_${DateTime.now().millisecondsSinceEpoch}',
        title: '连续打卡30天',
        emoji: '⚡',
        createdAt: DateTime.now(),
        type: 'milestone',
      ));
    }
  }

  /// 检查并添加首次聊天记忆
  Future<void> checkAndAddFirstChatMemory() async {
    final memories = getPetMemoryHighlights();
    if (!memories.any((m) => m.type == 'chat')) {
      await addPetMemoryHighlight(PetMemoryHighlight(
        id: 'first_chat_${DateTime.now().millisecondsSinceEpoch}',
        title: '第一次聊天',
        emoji: '💬',
        createdAt: DateTime.now(),
        type: 'chat',
      ));
    }
  }

  /// 检查并添加徽章解锁记忆
  Future<void> checkAndAddBadgeMemory(String badgeName) async {
    await addPetMemoryHighlight(PetMemoryHighlight(
      id: 'badge_${DateTime.now().millisecondsSinceEpoch}',
      title: '解锁「$badgeName」',
      emoji: '🏆',
      createdAt: DateTime.now(),
      type: 'badge',
    ));
  }

  /// 检查并添加外观升级记忆
  Future<void> checkAndAddLevelUpMemory(int newLevel) async {
    await addPetMemoryHighlight(PetMemoryHighlight(
      id: 'levelup_${DateTime.now().millisecondsSinceEpoch}',
      title: '外观升级 Lv$newLevel',
      emoji: '⬆️',
      createdAt: DateTime.now(),
      type: 'level',
    ));
  }

  // ====== 宠物亲密度 ======
  /// 获取亲密度值（0-100）
  int getPetIntimacy() {
    return _prefs.getInt(_keyPetIntimacy) ?? 0;
  }

  /// 获取亲密度等级数字（1-5）
  int getPetIntimacyLevel() {
    final intimacy = getPetIntimacy();
    if (intimacy >= 80) return 5;
    if (intimacy >= 60) return 4;
    if (intimacy >= 40) return 3;
    if (intimacy >= 20) return 2;
    return 1;
  }

  /// 计算亲密度等级名称
  String getPetIntimacyLevelName() {
    final level = getPetIntimacyLevel();
    switch (level) {
      case 5: return '灵魂伴侣';
      case 4: return '好友';
      case 3: return '熟人';
      case 2: return '点头之交';
      default: return '初次见面';
    }
  }

  /// 增加亲密度
  /// 返回是否升级了等级
  Future<bool> addPetIntimacy(int amount) async {
    final oldLevel = getPetIntimacyLevel();
    final current = getPetIntimacy();
    final newIntimacy = (current + amount).clamp(0, 100);
    await _prefs.setInt(_keyPetIntimacy, newIntimacy);
    await _prefs.setString(_keyLastIntimacyUpdate, DateTime.now().toIso8601String());
    final newLevel = getPetIntimacyLevel();
    return newLevel > oldLevel;
  }

  // ====== Onboarding ======
  bool get isOnboardingComplete => _prefs.getBool(_keyOnboardingComplete) ?? false;

  Future<void> setOnboardingComplete(bool value) async {
    await _prefs.setBool(_keyOnboardingComplete, value);
  }

  // ====== 用户数据 ======
  Future<void> saveUserStats(UserStats stats) async {
    await _prefs.setString(_keyUserStats, jsonEncode(stats.toJson()));
  }

  UserStats getUserStats() {
    final str = _prefs.getString(_keyUserStats);
    if (str == null) {
      return UserStats(
        level: 1,
        currentXP: 0,
        totalXP: 0,
        streak: 0,
        totalCheckIns: 0,
      );
    }
    try {
      return UserStats.fromJson(jsonDecode(str));
    } catch (e) {
      debugPrint('[StorageService] getUserStats decode error: $e');
      return UserStats(
        level: 1,
        currentXP: 0,
        totalXP: 0,
        streak: 0,
        totalCheckIns: 0,
      );
    }
  }

  // ====== 反愿景 ======
  Future<void> saveAntiVision(String content) async {
    await _prefs.setString(_keyAntiVision, content);
  }

  String getAntiVision() {
    return _prefs.getString(_keyAntiVision) ?? '';
  }

  // ====== 愿景 ======
  Future<void> saveVision(String content) async {
    await _prefs.setString(_keyVision, content);
  }

  String getVision() {
    return _prefs.getString(_keyVision) ?? '';
  }

  // ====== 年度目标 ======
  Future<void> saveYearGoal(String content) async {
    await _prefs.setString(_keyYearGoal, content);
  }

  String getYearGoal() {
    return _prefs.getString(_keyYearGoal) ?? '';
  }

  // ====== 年度计划引导 ======
  bool needsAnnualPlanGuide() {
    final stats = getUserStats();
    if (stats.totalCheckIns < 7) return false;
    final vision = getVision();
    final yearGoal = getYearGoal();
    // 用户未填写或使用了默认值
    return (vision.isEmpty || vision == '成为更好的自己') &&
           (yearGoal.isEmpty || yearGoal == '持续成长');
  }

  String getLastAnnualPlanGuideDate() {
    return _prefs.getString('last_annual_plan_guide') ?? '';
  }

  Future<void> saveLastAnnualPlanGuideDate(DateTime date) async {
    await _prefs.setString('last_annual_plan_guide', date.toIso8601String());
  }

  // ====== 月度Boss ======
  Future<void> saveMonthlyBossFromOnboarding(String content) async {
    final now = DateTime.now();
    final boss = MonthlyBoss(
      content: content,
      month: now.month,
      year: now.year,
      totalDays: DateTime(now.year, now.month + 1, 0).day,
      hp: 0,
    );
    await saveMonthlyBoss(boss);
  }

  // ====== 每日杠杆 ======
  // 存储格式：List<Map<String, String>> 每个元素包含 obstacle（内心障碍）和 plan（IF-THEN 计划）
  Future<void> saveDailyLevers(List<Map<String, String>> levers) async {
    await _prefs.setString(_keyDailyLevers, jsonEncode(levers));
  }

  List<Map<String, String>> getDailyLevers() {
    final str = _prefs.getString(_keyDailyLevers);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is String) {
            // 兼容旧数据：只有计划文本，没有障碍字段
            return {'obstacle': '', 'plan': sanitizeText(e)};
          }
          if (e is Map) {
            final map = Map<String, dynamic>.from(e);
            return {
              'obstacle': sanitizeText(map['obstacle']?.toString() ?? ''),
              'plan': sanitizeText(map['plan']?.toString() ?? ''),
            };
          }
          return null;
        }).whereType<Map<String, String>>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getDailyLevers decode error: $e');
    }
    return [];
  }

  // ====== 每日行动 ======
  Future<void> saveDailyActions(List<String> actions) async {
    await _prefs.setString(_keyDailyActions, jsonEncode(actions));
  }

  List<String> getDailyActions() {
    final str = _prefs.getString(_keyDailyActions);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.whereType<String>().map(sanitizeText).toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getDailyActions decode error: $e');
    }
    return [];
  }

  // ====== 今日一刻（每日记录） ======
  /// 保存某一天的「今日一刻」记录
  Future<void> saveDailyMoment(DateTime date, String content) async {
    final dateStr = _formatDateKey(date);
    final key = '$_keyDailyMomentPrefix$dateStr';
    await _prefs.setString(key, content);
  }

  /// 获取某一天的「今日一刻」记录
  String? getDailyMoment(DateTime date) {
    final dateStr = _formatDateKey(date);
    final key = '$_keyDailyMomentPrefix$dateStr';
    final content = _prefs.getString(key);
    return content?.isEmpty == true ? null : content;
  }

  String _formatDateKey(DateTime date) {
    return '${date.year}_${date.month.toString().padLeft(2, '0')}_${date.day.toString().padLeft(2, '0')}';
  }

  // ====== 约束条件 ======
  Future<void> saveConstraints(String content) async {
    await _prefs.setString(_keyConstraints, content);
  }

  String getConstraints() {
    return _prefs.getString(_keyConstraints) ?? '';
  }

  // ====== 极简模式 ======
  Future<void> saveMinimalMode(bool value) async {
    await _prefs.setBool(_keyMinimalMode, value);
  }

  bool getMinimalMode() {
    return _prefs.getBool(_keyMinimalMode) ?? false;
  }

  // ====== 诱惑捆绑 ======
  Future<void> saveTemptingBundling(String content) async {
    await _prefs.setString(_keyTemptingBundling, content);
  }

  String getTemptingBundling() {
    return _prefs.getString(_keyTemptingBundling) ?? '';
  }

  // ====== 最后复盘月份 ======
  /// 记录用户已完成复盘的月份，格式 "YYYY-MM"
  Future<void> saveLastReviewMonth(String yearMonth) async {
    await _prefs.setString(_keyLastReviewMonth, yearMonth);
  }

  String? getLastReviewMonth() {
    return _prefs.getString(_keyLastReviewMonth);
  }

  /// 检查是否需要显示月度复盘（月初或月底）
  bool shouldShowMonthlyReview() {
    final now = DateTime.now();
    final currentMonth = '${now.year}-${now.month.toString().padLeft(2, '0')}';
    final lastReview = getLastReviewMonth();
    // 需要复盘的条件：本月还没做过复盘，且是月末(25-31)或月初(1-5)
    if (lastReview == currentMonth) return false;
    final day = now.day;
    return day >= 25 || day <= 5;
  }

  /// 获取待复盘的月份信息，返回 [year, month]
  List<int> getReviewMonth() {
    final now = DateTime.now();
    int year = now.year;
    int month = now.month;
    // 月初(1-5号)复盘上个月
    if (now.day <= 5) {
      month -= 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
    }
    return [year, month];
  }

  // ====== 年度身份 ======
  Future<void> saveAnnualIdentity(String content) async {
    await _prefs.setString(_keyAnnualIdentity, content);
  }

  String getAnnualIdentity() {
    return _prefs.getString(_keyAnnualIdentity) ?? '';
  }

  // ====== 暗色模式 ======
  Future<void> saveDarkMode(bool isDark) async {
    await _prefs.setBool(_keyDarkMode, isDark);
  }

  bool getDarkMode() {
    return _prefs.getBool(_keyDarkMode) ?? false;
  }

  // ====== 提醒设置 ======
  int getReminderHour() {
    return _prefs.getInt(_keyReminderHour) ?? 21;
  }

  int getReminderMinute() {
    return _prefs.getInt(_keyReminderMinute) ?? 0;
  }

  Future<void> saveReminderTime(int hour, int minute) async {
    await _prefs.setInt(_keyReminderHour, hour);
    await _prefs.setInt(_keyReminderMinute, minute);
  }

  bool getNotificationsEnabled() {
    return _prefs.getBool(_keyNotificationsEnabled) ?? true;
  }

  Future<void> saveNotificationsEnabled(bool enabled) async {
    await _prefs.setBool(_keyNotificationsEnabled, enabled);
  }

  // ====== Streak补救 ======
  /// 检查本月是否已使用过补救
  bool isStreakRemedyUsedThisMonth() {
    final now = DateTime.now();
    final monthKey = '${now.year}-${now.month}';
    List<String> usedMonths;
    try {
      usedMonths = _prefs.getStringList(_keyStreakRemedyUsedMonths) ?? [];
    } catch (e) {
      debugPrint('[StorageService] isStreakRemedyUsedThisMonth error: $e');
      usedMonths = [];
    }
    return usedMonths.contains(monthKey);
  }

  /// 使用补救（标记本月已使用）
  Future<void> useStreakRemedy() async {
    final now = DateTime.now();
    final monthKey = '${now.year}-${now.month}';
    List<String> usedMonths;
    try {
      usedMonths = _prefs.getStringList(_keyStreakRemedyUsedMonths) ?? [];
    } catch (e) {
      debugPrint('[StorageService] useStreakRemedy error: $e');
      usedMonths = [];
    }
    if (!usedMonths.contains(monthKey)) {
      usedMonths.add(monthKey);
      await _prefs.setStringList(_keyStreakRemedyUsedMonths, usedMonths);
    }
  }

  /// 获取本月是否可补救
  bool canUseStreakRemedy() {
    return !isStreakRemedyUsedThisMonth();
  }

  // ====== 专注时段提醒 ======
  /// 专注提醒数据结构
  static const List<int> focusDurations = [15, 25, 30, 45, 60];

  Future<void> saveFocusReminders(List<Map<String, dynamic>> reminders) async {
    await _prefs.setString(_keyFocusReminders, jsonEncode(reminders));
  }

  List<Map<String, dynamic>> getFocusReminders() {
    final str = _prefs.getString(_keyFocusReminders);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.whereType<Map<String, dynamic>>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getFocusReminders decode error: $e');
    }
    return [];
  }

  Future<void> addFocusReminder(String leverId, String leverContent, int hour, int minute, int duration) async {
    final reminders = getFocusReminders();
    // 检查是否已存在
    reminders.removeWhere((r) => r['leverId'] == leverId);
    reminders.add({
      'leverId': leverId,
      'leverContent': leverContent,
      'hour': hour,
      'minute': minute,
      'duration': duration,
    });
    await saveFocusReminders(reminders);
  }

  Future<void> removeFocusReminder(String leverId) async {
    final reminders = getFocusReminders();
    reminders.removeWhere((r) => r['leverId'] == leverId);
    await saveFocusReminders(reminders);
  }

  // ====== 打卡记录 ======
  Future<void> saveCheckIns(List<CheckIn> checkIns) async {
    final list = checkIns.map((c) => c.toJson()).toList();
    await _prefs.setString(_keyCheckIns, jsonEncode(list));
  }

  List<CheckIn> getCheckIns() {
    final str = _prefs.getString(_keyCheckIns);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return CheckIn.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<CheckIn>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getCheckIns decode error: $e');
    }
    return [];
  }

  // ====== 周复盘数据 ======
  /// 获取周复盘数据
  Map<String, dynamic> getWeeklyReview() {
    final now = DateTime.now();
    final weekStart = now.subtract(Duration(days: now.weekday - 1));
    final weekStartDate = DateTime(weekStart.year, weekStart.month, weekStart.day);

    // 获取本周打卡记录
    final allCheckIns = getCheckIns();
    final weeklyCheckIns = allCheckIns.where((c) =>
        c.date.isAfter(weekStartDate.subtract(const Duration(days: 1))) &&
        c.date.isBefore(weekStartDate.add(const Duration(days: 7)))).toList();

    // 计算本周数据
    final checkInDays = weeklyCheckIns.length;
    final totalLeverPlans = getDailyLevers().length;

    // 获取宠物状态
    final petMood = getCurrentMoodValue();
    final petIntimacy = getPetIntimacy();

    return {
      'weekStart': weekStartDate.toIso8601String(),
      'checkInDays': checkInDays,
      'totalDays': 7,
      'completionRate': totalLeverPlans > 0
          ? ((checkInDays / totalLeverPlans) * 100).round().clamp(0, 100)
          : 0,
      'petMood': petMood,
      'petIntimacy': petIntimacy,
      'checkIns': weeklyCheckIns.map((c) => c.toJson()).toList(),
    };
  }

  /// 获取月复盘数据
  Map<String, dynamic> getMonthlyReview() {
    final now = DateTime.now();
    final monthStart = DateTime(now.year, now.month, 1);

    // 获取本月打卡记录
    final allCheckIns = getCheckIns();
    final monthlyCheckIns = allCheckIns.where((c) =>
        c.date.isAfter(monthStart.subtract(const Duration(days: 1)))).toList();

    // 获取本月Boss状态
    final boss = getMonthlyBoss();

    // 计算本月数据
    final checkInDays = monthlyCheckIns.length;
    final daysInMonth = DateTime(now.year, now.month + 1, 0).day;
    final daysPassed = now.day;

    return {
      'monthStart': monthStart.toIso8601String(),
      'checkInDays': checkInDays,
      'totalDays': daysPassed,
      'completionRate': daysPassed > 0
          ? ((checkInDays / daysPassed) * 100).round().clamp(0, 100)
          : 0,
      'bossHp': boss?.hp ?? 0,
      'bossTotal': boss?.totalDays ?? 0,
      'bossName': boss?.content ?? '本月挑战',
    };
  }

  // ====== 徽章 ======
  Future<void> saveBadges(List<AppBadge> badges) async {
    // 新系统：只保存已解锁的徽章 ID 列表
    final unlockedIds = badges
        .where((b) => b.isUnlocked)
        .map((b) => b.id)
        .toList();
    await _prefs.setStringList(_keyBadges, unlockedIds);

    // 同时保存每个徽章的解锁时间
    for (final badge in badges) {
      if (badge.isUnlocked && badge.unlockedAt != null) {
        await _prefs.setString(
          '${_keyBadgeUnlockedAt}_${badge.id}',
          badge.unlockedAt!.toIso8601String(),
        );
      }
    }
  }

  List<AppBadge> getBadges() {
    // 获取已解锁的徽章
    List<String> unlockedIds = [];

    // 尝试用新格式读取（StringList）
    try {
      final list = _prefs.getStringList(_keyBadges);
      if (list != null) {
        unlockedIds = list;
      }
    } catch (e) {
      debugPrint('[StorageService] getBadges getStringList error: $e, trying old format');
    }

    // 如果新格式没读到，尝试旧格式（String JSON）
    if (unlockedIds.isEmpty) {
      try {
        final jsonStr = _prefs.getString(_keyBadges);
        if (jsonStr != null) {
          // 旧格式：读取完整的 AppBadge 列表，提取 id
          final dynamic decoded = jsonDecode(jsonStr);
          if (decoded is List) {
            unlockedIds = decoded
                .map((e) => e is Map ? e['id']?.toString() : null)
                .whereType<String>()
                .toList();
            debugPrint('[StorageService] migrated ${unlockedIds.length} badges from old format');
          }
        }
      } catch (e) {
        debugPrint('[StorageService] getBadges old format error: $e');
      }
    }

    final unlockedSet = unlockedIds.toSet();

    // 返回所有定义 + 解锁状态
    return AchievementDefinitions.all.map((def) {
      if (unlockedSet.contains(def.id)) {
        final unlockedAtStr = _prefs.getString('${_keyBadgeUnlockedAt}_${def.id}');
        return AppBadge(
          id: def.id,
          name: def.name,
          description: def.description,
          icon: 'emoji:${def.emoji}',
          isUnlocked: true,
          unlockedAt: unlockedAtStr != null ? DateTime.parse(unlockedAtStr) : null,
        );
      }
      return AppBadge(
        id: def.id,
        name: def.name,
        description: def.description,
        icon: 'emoji:${def.emoji}',
        isUnlocked: false,
      );
    }).toList();
  }

  /// 解锁成就
  /// 返回解锁的成就，如果没有则返回null
  Future<Badge?> unlockBadge(String badgeId) async {
    List<String> unlockedIds;
    try {
      unlockedIds = _prefs.getStringList(_keyBadges) ?? [];
    } catch (e) {
      debugPrint('[StorageService] unlockBadge getStringList error: $e');
      unlockedIds = [];
    }
    if (unlockedIds.contains(badgeId)) return null; // 已经解锁

    final def = AchievementDefinitions.all.firstWhere(
      (d) => d.id == badgeId,
      orElse: () => AchievementDefinitions.all.first,
    );

    if (def.id == AchievementDefinitions.all.first.id && def.id != badgeId) return null; // 没找到

    unlockedIds.add(badgeId);
    await _prefs.setStringList(_keyBadges, unlockedIds);
    await _prefs.setString('${_keyBadgeUnlockedAt}_$badgeId', DateTime.now().toIso8601String());

    // 发放奖励
    if (def.reward > 0) {
      await addPetCoins(def.reward, PetCoinReason.badgeUnlock);
    }

    return Badge(
      id: def.id,
      name: def.name,
      description: def.description,
      emoji: def.emoji,
      isUnlocked: true,
      unlockedAt: DateTime.now(),
      isHidden: def.isHidden,
      reward: def.reward,
    );
  }

  /// 检查并解锁成就
  /// 返回刚解锁的成就列表
  Future<List<Badge>> checkAndUnlockAchievements() async {
    final newlyUnlocked = <Badge>[];
    final stats = getUserStats();
    List<String> unlockedIds;
    try {
      unlockedIds = _prefs.getStringList(_keyBadges) ?? [];
    } catch (e) {
      debugPrint('[StorageService] checkAndUnlockAchievements error: $e');
      unlockedIds = [];
    }
    final unlockedSet = unlockedIds.toSet();

    // 首次打卡
    if (stats.totalCheckIns >= 1 && !unlockedSet.contains('first_checkin')) {
      final badge = await unlockBadge('first_checkin');
      if (badge != null) newlyUnlocked.add(badge);
    }

    // 连续打卡
    if (stats.streak >= 3 && !unlockedSet.contains('streak_3')) {
      final badge = await unlockBadge('streak_3');
      if (badge != null) newlyUnlocked.add(badge);
    }
    if (stats.streak >= 7 && !unlockedSet.contains('streak_7')) {
      final badge = await unlockBadge('streak_7');
      if (badge != null) newlyUnlocked.add(badge);
    }
    if (stats.streak >= 30 && !unlockedSet.contains('streak_30')) {
      final badge = await unlockBadge('streak_30');
      if (badge != null) newlyUnlocked.add(badge);
    }
    if (stats.streak >= 100 && !unlockedSet.contains('streak_100')) {
      final badge = await unlockBadge('streak_100');
      if (badge != null) newlyUnlocked.add(badge);
    }

    // 累计打卡
    if (stats.totalCheckIns >= 100 && !unlockedSet.contains('centurion')) {
      final badge = await unlockBadge('centurion');
      if (badge != null) newlyUnlocked.add(badge);
    }

    // 检查隐藏成就 - 时间相关
    final now = DateTime.now();
    if (now.hour >= 1 && now.hour < 5 && !unlockedSet.contains('night_owl')) {
      final badge = await unlockBadge('night_owl');
      if (badge != null) newlyUnlocked.add(badge);
    }
    if (now.hour >= 5 && now.hour < 6 && !unlockedSet.contains('early_bird')) {
      final badge = await unlockBadge('early_bird');
      if (badge != null) newlyUnlocked.add(badge);
    }
    if (now.hour >= 23 && now.hour < 24 && !unlockedSet.contains('late_night')) {
      final badge = await unlockBadge('late_night');
      if (badge != null) newlyUnlocked.add(badge);
    }

    return newlyUnlocked;
  }

  List<AppBadge> get _defaultBadges => [
    AppBadge(
      id: '1',
      name: '初醒',
      description: '开始了，就是最好的时刻',
      icon: 'assets/images/badge/badge_01_hatch.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '2',
      name: '连续7天',
      description: '7天，你开始形成习惯',
      icon: 'assets/images/badge/badge_02_fire7.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '3',
      name: '连续14天',
      description: '两周，行动成了本能',
      icon: 'assets/images/badge/badge_03_lightning.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '4',
      name: '连续30天',
      description: '一个月，你已经不一样了',
      icon: 'assets/images/badge/badge_04_gem.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '5',
      name: '连续100天',
      description: '百日蜕变，你活成了想成为的人',
      icon: 'assets/images/badge/badge_05_crown.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '6',
      name: '完成第1个挑战',
      description: '击败本月挑战，身份又近一步',
      icon: 'assets/images/badge/badge_06_target.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '7',
      name: '月度冠军',
      description: '半年同行，持续在行动',
      icon: 'assets/images/badge/badge_07_trophy.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '8',
      name: '反愿景坚守者',
      description: '一年坚守，你活成了反愿景的反面',
      icon: 'assets/images/badge/badge_08_skull.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '9',
      name: '完美月份',
      description: '整月无缺，这是你的证明',
      icon: 'assets/images/badge/badge_09_calendar.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '10',
      name: '重新出发',
      description: '跌倒了再站起来，比第一次更勇敢',
      icon: 'assets/images/badge/badge_10_sprout.png',
      isUnlocked: false,
    ),
    // v0.2.3 规划徽章
    AppBadge(
      id: '11',
      name: '规划者',
      description: '你已经想清楚要逃避什么',
      icon: 'assets/images/badge/badge_11_planner.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '12',
      name: '愿景家',
      description: '你有画面了，知道要活成谁',
      icon: 'assets/images/badge/badge_12_visionary.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '13',
      name: '年度目标',
      description: '主线任务已确认',
      icon: 'assets/images/badge/badge_13_target.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '14',
      name: '底线',
      description: '你的底线，你来定',
      icon: 'assets/images/badge/badge_14_baseline.png',
      isUnlocked: false,
    ),
    AppBadge(
      id: '15',
      name: '完整规划',
      description: '这是一个完整的自己',
      icon: 'assets/images/badge/badge_15_complete.png',
      isUnlocked: false,
    ),
  ];

  // ====== 月度Boss ======
  Future<void> saveMonthlyBoss(MonthlyBoss boss) async {
    await _prefs.setString(_keyMonthlyBoss, jsonEncode(boss.toJson()));
  }

  MonthlyBoss? getMonthlyBoss() {
    final str = _prefs.getString(_keyMonthlyBoss);
    if (str == null) return null;
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is Map) {
        final json = decoded.cast<String, dynamic>();

        // 从 bossTasks 重建干净的 content（避免 content 字段乱码）
        final bossTasks = getBossTasks();
        final cleanContent = bossTasks.isNotEmpty
            ? bossTasks.values.map((actions) => actions.isNotEmpty ? actions.first : '').where((s) => s.isNotEmpty).join('；')
            : sanitizeText(json['content']?.toString() ?? '');

        return MonthlyBoss(
          content: cleanContent,
          month: json['month'] as int? ?? DateTime.now().month,
          year: json['year'] as int? ?? DateTime.now().year,
          totalDays: json['totalDays'] as int? ?? 0,
          hp: json['hp'] as int? ?? 0,
        );
      }
    } catch (e) {
      debugPrint('[StorageService] getMonthlyBoss decode error: $e');
    }
    return null;
  }

  // Per-boss 存储（v2 扩展）
  static const String _keySelectedBossTypes = 'selected_boss_types';
  static const String _keyCustomBosses = 'custom_bosses';
  static const String _keyBossTasks = 'boss_tasks';

  List<String> getSelectedBossTypes() {
    final str = _prefs.getString(_keySelectedBossTypes);
    if (str == null) return [];
    final List decoded = jsonDecode(str);
    return decoded.cast<String>();
  }

  Future<void> saveSelectedBossTypes(List<String> types) async {
    await _prefs.setString(_keySelectedBossTypes, jsonEncode(types));
  }

  List<String> getCustomBosses() {
    final str = _prefs.getString(_keyCustomBosses);
    if (str == null) return [];
    final List decoded = jsonDecode(str);
    return decoded.cast<String>();
  }

  Future<void> saveCustomBosses(List<String> bosses) async {
    await _prefs.setString(_keyCustomBosses, jsonEncode(bosses));
  }

  Map<String, List<String>> getBossTasks() {
    final str = _prefs.getString(_keyBossTasks);
    if (str == null) return {};
    final decoded = jsonDecode(str) as Map<String, dynamic>;
    return decoded.map((k, v) => MapEntry(k, (v as List).cast<String>()));
  }

  Future<void> saveBossTasks(Map<String, List<String>> tasks) async {
    await _prefs.setString(_keyBossTasks, jsonEncode(tasks));
  }

  // ====== 保存所有 onboarding 数据 ======
  
  /// 根据 Boss 内容自动生成每日行动
  List<String> _generateDailyActionsFromBoss(String bossContent) {
    final actions = <String>[];
    final lower = bossContent.toLowerCase();

    if (lower.contains('读书') || lower.contains('阅读') || lower.contains('书')) {
      actions.addAll(['每天阅读', '记录读书心得']);
    }
    if (lower.contains('运动') || lower.contains('跑步') || lower.contains('健身') || lower.contains('锻炼')) {
      actions.addAll(['每天运动30分钟', '运动后拉伸']);
    }
    if (lower.contains('早起') || lower.contains('早睡')) {
      actions.addAll(['按时起床', '保证睡眠时间']);
    }
    if (lower.contains('写作') || lower.contains('写') || lower.contains('日记')) {
      actions.addAll(['每天写作', '记录想法']);
    }
    if (lower.contains('英语') || lower.contains('外语') || lower.contains('语言')) {
      actions.addAll(['每天学习英语', '练习口语或听力']);
    }
    if (lower.contains('冥想') || lower.contains('正念')) {
      actions.addAll(['每天冥想10分钟', '保持专注']);
    }
    if (lower.contains('饮食') || lower.contains('减肥') || lower.contains('健康')) {
      actions.addAll(['健康饮食', '记录饮食情况']);
    }
    // 默认行动
    if (actions.isEmpty) {
      actions.addAll(['制定今日计划', '回顾完成情况']);
    }
    return actions.take(3).toList();
  }

Future<void> saveOnboardingData({
    required String antiVision,
    required String vision,
    required String yearGoal,
    required String monthlyBoss,
    required List<Map<String, String>> dailyLevers,
    required String constraints,
    String temptingBundling = '',
    List<String> dailyActions = const [],
  }) async {
    // 保存月度 Boss
    final now = DateTime.now();
    final boss = MonthlyBoss(
      content: monthlyBoss,
      month: now.month,
      year: now.year,
      totalDays: DateTime(now.year, now.month + 1, 0).day,
      hp: 0,
    );

    // 顺序写入，避免并发导致 SharedPreferences 失败
    await saveAntiVision(antiVision);
    await saveVision(vision);
    await saveYearGoal(yearGoal);
    await saveMonthlyBoss(boss);
    await saveDailyLevers(dailyLevers);
    await saveDailyActions(dailyActions);
    await saveConstraints(constraints);
    await saveTemptingBundling(temptingBundling);
    await setOnboardingComplete(true);
    await saveBadges(_defaultBadges);
    await saveLastReviewMonth('${now.year}-${now.month.toString().padLeft(2, '0')}');
    // 首次领养宠物，记录领养日期，随机分配宠物类型，生成性格
    if (getPetAdoptDate() == null) {
      await savePetAdoptDate(now);
      final assignedPet = assignRandomPet();
      await savePetType(assignedPet.type);
      // 生成大五人格并保存
      final personality = PetPersonality.random();
      await savePetPersonality(personality);
      // 根据宠物类型设置正确的 PetSoul
      final personalityDesc = _getPetPersonalityFromType(assignedPet.type);
      final speakingStyle = _getPetSpeakingStyleFromPersonality(assignedPet.personality);
      final defaultTone = _getPetDefaultToneFromPersonality(assignedPet.personality);
      await savePetSoul(PetSoul(
        name: assignedPet.name,
        personality: personalityDesc,
        speakingStyle: speakingStyle,
        tone: defaultTone,
        useEmoji: true,
        defaultGreeting: assignedPet.greeting,
        type: assignedPet.type,
        petEmoji: assignedPet.emoji,
      ));
    }
  }

  // ====== 规划徽章检查 ======
  /// 检查并解锁规划徽章
  /// 当用户设置反愿景/愿景/年度目标/约束条件时调用
  Future<List<AppBadge>> checkPlanningBadges() async {
    final badges = getBadges();
    final antiVision = getAntiVision();
    final vision = getVision();
    final yearGoal = getYearGoal();
    final constraints = getConstraints();

    bool updated = false;
    final now = DateTime.now();

    // 检查各单项徽章
    final antiVisionBadge = badges.firstWhere((b) => b.id == '11', orElse: () => badges.first);
    if (antiVision.isNotEmpty && !antiVisionBadge.isUnlocked) {
      final idx = badges.indexWhere((b) => b.id == '11');
      if (idx >= 0) {
        badges[idx] = AppBadge(
          id: '11',
          name: antiVisionBadge.name,
          description: antiVisionBadge.description,
          icon: antiVisionBadge.icon,
          isUnlocked: true,
          unlockedAt: now,
        );
        updated = true;
      }
    }

    final visionBadge = badges.firstWhere((b) => b.id == '12', orElse: () => badges.first);
    if (vision.isNotEmpty && !visionBadge.isUnlocked) {
      final idx = badges.indexWhere((b) => b.id == '12');
      if (idx >= 0) {
        badges[idx] = AppBadge(
          id: '12',
          name: visionBadge.name,
          description: visionBadge.description,
          icon: visionBadge.icon,
          isUnlocked: true,
          unlockedAt: now,
        );
        updated = true;
      }
    }

    final yearGoalBadge = badges.firstWhere((b) => b.id == '13', orElse: () => badges.first);
    if (yearGoal.isNotEmpty && !yearGoalBadge.isUnlocked) {
      final idx = badges.indexWhere((b) => b.id == '13');
      if (idx >= 0) {
        badges[idx] = AppBadge(
          id: '13',
          name: yearGoalBadge.name,
          description: yearGoalBadge.description,
          icon: yearGoalBadge.icon,
          isUnlocked: true,
          unlockedAt: now,
        );
        updated = true;
      }
    }

    final constraintsBadge = badges.firstWhere((b) => b.id == '14', orElse: () => badges.first);
    if (constraints.isNotEmpty && !constraintsBadge.isUnlocked) {
      final idx = badges.indexWhere((b) => b.id == '14');
      if (idx >= 0) {
        badges[idx] = AppBadge(
          id: '14',
          name: constraintsBadge.name,
          description: constraintsBadge.description,
          icon: constraintsBadge.icon,
          isUnlocked: true,
          unlockedAt: now,
        );
        updated = true;
      }
    }

    // 检查完整规划徽章（全部4项都完成）
    final completeBadge = badges.firstWhere((b) => b.id == '15', orElse: () => badges.first);
    final allFourCompleted = antiVision.isNotEmpty && vision.isNotEmpty && yearGoal.isNotEmpty && constraints.isNotEmpty;
    if (allFourCompleted && !completeBadge.isUnlocked) {
      final idx = badges.indexWhere((b) => b.id == '15');
      if (idx >= 0) {
        badges[idx] = AppBadge(
          id: '15',
          name: completeBadge.name,
          description: completeBadge.description,
          icon: completeBadge.icon,
          isUnlocked: true,
          unlockedAt: now,
        );
        updated = true;
      }
    }

    if (updated) {
      await saveBadges(badges);
    }

    return badges;
  }

  // ====== 根据累计打卡天数更新外观等级（6阶段进化体系）======
  /// 设计：🥚蛋(0天) → 🐣孵化(3天) → 🔥初级(7天) → ⚡中级(30天) → 👑高级(100天) → 🌟终极(365天)
  Future<void> updateAppearanceLevelFromStreak(int totalDays) async {
    final newLevel = PetAppearanceLevel.calculateStage(totalDays);
    // 只有升级才更新，不降级
    if (newLevel > getPetAppearanceLevel()) {
      await savePetAppearanceLevel(newLevel);
    }
  }

  // ====== 推送显示控制 ======
  /// 检查今天是否已经打卡过
  bool hasCheckedInToday() {
    final lastCheckInDateStr = _prefs.getString(_keyLastCheckInDate);
    if (lastCheckInDateStr == null) return false;

    final lastCheckInDate = DateTime.tryParse(lastCheckInDateStr);
    if (lastCheckInDate == null) return false;

    return app_date.AppDateUtils.isToday(lastCheckInDate);
  }

  /// 标记今天已经打卡
  Future<void> markCheckedInToday() async {
    await _prefs.setString(_keyLastCheckInDate, DateTime.now().toIso8601String());
  }

  /// 获取今天已经显示推送的次数
  int getPushShowCountToday() {
    final lastShowDateStr = _prefs.getString(_keyLastPushShowDate);
    if (lastShowDateStr == null) return 0;

    final lastShowDate = DateTime.tryParse(lastShowDateStr);
    if (lastShowDate == null) return 0;

    if (!app_date.AppDateUtils.isToday(lastShowDate)) return 0;
    return _prefs.getInt(_keyPushShowCountToday) ?? 0;
  }

  /// 根据亲密度获取今天最多显示次数
  int getMaxPushShowCountPerDay(int intimacy) {
    // 亲密度等级对应的每天最多显示次数：
    // Lv1 (0-19): 1次
    // Lv2 (20-39): 2次
    // Lv3 (40-59): 3次
    // Lv4 (60-79): 4次
    // Lv5 (80-100): 5次
    if (intimacy >= 80) return 5;
    if (intimacy >= 60) return 4;
    if (intimacy >= 40) return 3;
    if (intimacy >= 20) return 2;
    return 1;
  }

  /// 获取两次显示之间的最小间隔（小时）
  int getMinPushIntervalHours(int intimacy) {
    // 亲密度越高，间隔越短
    if (intimacy >= 80) return 2;   // 2小时
    if (intimacy >= 60) return 3;   // 3小时
    if (intimacy >= 40) return 4;   // 4小时
    if (intimacy >= 20) return 5;   // 5小时
    return 6;                         // 6小时
  }

  /// 检查距离上次显示是否已经过了足够时间
  bool hasEnoughTimeSinceLastPush(DateTime now, int intimacy) {
    final lastShowTimeStr = _prefs.getString(_keyLastPushShowTime);
    if (lastShowTimeStr == null) return true;

    final lastShowTime = DateTime.tryParse(lastShowTimeStr);
    if (lastShowTime == null) return true;

    final intervalHours = getMinPushIntervalHours(intimacy);
    return now.difference(lastShowTime).inHours >= intervalHours;
  }

  /// 检查是否应该触发保底策略（晚上8点后有未完成的今日行动）
  bool shouldTriggerGuaranteedPush(DateTime now, int countToday) {
    // 晚上8点后
    if (now.hour < 20) return false;

    // 今天还没显示过推送
    if (countToday > 0) return false;

    // 检查是否有未完成的今日行动
    final levers = getDailyLevers();
    return levers.isNotEmpty;
  }

  /// 综合判断是否应该显示推送
  bool shouldShowPush() {
    final now = DateTime.now();
    final countToday = getPushShowCountToday();
    final intimacy = getPetIntimacy();
    final maxCount = getMaxPushShowCountPerDay(intimacy);

    // 保底策略：晚上8点后有未完成行动且今天没显示过
    if (shouldTriggerGuaranteedPush(now, countToday)) return true;

    // 超过今天最大次数，不显示
    if (countToday >= maxCount) return false;

    // 距离上次显示时间不够，不显示
    if (countToday > 0 && !hasEnoughTimeSinceLastPush(now, intimacy)) return false;

    // 每天至少显示1次：如果今天还没显示过，且已经过了中午12点
    if (countToday == 0 && now.hour >= 12) return true;

    // 其他情况：有概率显示（亲密度越高概率越大）
    final random = now.millisecond % 100;

    int threshold;
    if (intimacy >= 80) threshold = 80;
    else if (intimacy >= 60) threshold = 60;
    else if (intimacy >= 40) threshold = 40;
    else if (intimacy >= 20) threshold = 25;
    else threshold = 15;

    return random < threshold;
  }

  /// 记录推送已显示
  Future<void> markPushShown() async {
    final now = DateTime.now();
    await _prefs.setString(_keyLastPushShowDate, now.toIso8601String());
    await _prefs.setString(_keyLastPushShowTime, now.toIso8601String());

    // 获取当前计数并更新，避免两次调用 getPushShowCountToday()
    final lastShowDateStr = _prefs.getString(_keyLastPushShowDate);
    int countToday = 0;
    if (lastShowDateStr != null) {
      final lastShowDate = DateTime.tryParse(lastShowDateStr);
      if (lastShowDate != null) {
        final isSameDay = now.year == lastShowDate.year &&
                         now.month == lastShowDate.month &&
                         now.day == lastShowDate.day;
        if (isSameDay) {
          countToday = _prefs.getInt(_keyPushShowCountToday) ?? 0;
        }
      }
    }
    await _prefs.setInt(_keyPushShowCountToday, countToday + 1);
  }

  // ====== 周复盘 ======
  /// 保存周复盘数据
  Future<void> saveWeeklyReview(int year, int week, {
    required String gratitude,
    required String nextWeekPlan,
  }) async {
    final key = '$_keyWeeklyReviewPrefix${year}_$week';
    final data = jsonEncode({
      'gratitude': gratitude,
      'nextWeekPlan': nextWeekPlan,
      'savedAt': DateTime.now().toIso8601String(),
    });
    await _prefs.setString(key, data);
  }

  /// 获取指定周的复盘数据
  Map<String, dynamic>? getWeeklyReviewByWeek(int year, int week) {
    final key = '$_keyWeeklyReviewPrefix${year}_$week';
    final str = _prefs.getString(key);
    if (str == null) return null;
    try {
      return jsonDecode(str) as Map<String, dynamic>;
    } catch (e) {
      return null;
    }
  }

  /// 检查某周是否已复盘
  bool hasWeeklyReview(int year, int week) {
    final key = '$_keyWeeklyReviewPrefix${year}_$week';
    return _prefs.containsKey(key);
  }

  // ====== 年复盘 ======
  /// 保存年复盘数据
  Future<void> saveYearlyReview(int year, {
    required String gratitude,
    required String summary,
    required String nextYearIdentity,
  }) async {
    final key = '$_keyYearlyReviewPrefix$year';
    final data = jsonEncode({
      'gratitude': gratitude,
      'summary': summary,
      'nextYearIdentity': nextYearIdentity,
      'savedAt': DateTime.now().toIso8601String(),
    });
    await _prefs.setString(key, data);
  }

  /// 获取年复盘数据
  Map<String, dynamic>? getYearlyReview(int year) {
    final key = '$_keyYearlyReviewPrefix$year';
    final str = _prefs.getString(key);
    if (str == null) return null;
    try {
      return jsonDecode(str) as Map<String, dynamic>;
    } catch (e) {
      return null;
    }
  }

  /// 检查某年是否已复盘
  bool hasYearlyReview(int year) {
    final key = '$_keyYearlyReviewPrefix$year';
    return _prefs.containsKey(key);
  }

  // ====== 行为分析报告 ======
  /// 获取当前周的 key（YYYY-WW 格式）
  String getCurrentWeekKey() {
    return BehaviorReport.currentWeekKey();
  }

  /// 获取上次分析的周
  String? getLastAnalyticsWeek() {
    return _prefs.getString(_keyLastAnalyticsWeek);
  }

  /// 判断是否应该生成行为报告
  bool shouldGenerateBehaviorReport() {
    final lastWeek = getLastAnalyticsWeek();
    if (lastWeek == null) return true;
    final currentWeek = getCurrentWeekKey();
    return lastWeek != currentWeek;
  }

  /// 获取所有行为分析报告
  List<BehaviorReport> getBehaviorReports() {
    final str = _prefs.getString(_keyBehaviorReports);
    if (str == null) return [];
    try {
      final dynamic decoded = jsonDecode(str);
      if (decoded is List) {
        return decoded.map((e) {
          if (e is Map) {
            return BehaviorReport.fromJson(e as Map<String, dynamic>);
          }
          return null;
        }).whereType<BehaviorReport>().toList();
      }
    } catch (e) {
      debugPrint('[StorageService] getBehaviorReports decode error: $e');
    }
    return [];
  }

  /// 保存行为报告列表
  Future<void> _saveBehaviorReports(List<BehaviorReport> reports) async {
    final list = reports.map((r) => r.toJson()).toList();
    await _prefs.setString(_keyBehaviorReports, jsonEncode(list));
  }

  /// 保存行为分析报告（同一周会替换）
  Future<void> saveBehaviorReport(BehaviorReport report) async {
    final reports = getBehaviorReports();
    final existingIndex = reports.indexWhere((r) => r.weekKey == report.weekKey);
    if (existingIndex >= 0) {
      reports[existingIndex] = report;
    } else {
      reports.add(report);
    }
    reports.sort((a, b) => b.weekKey.compareTo(a.weekKey));
    const maxReports = 12;
    if (reports.length > maxReports) {
      reports.removeRange(maxReports, reports.length);
    }
    await _saveBehaviorReports(reports);
    await _prefs.setString(_keyLastAnalyticsWeek, report.weekKey);
  }

  /// 获取指定周的行为报告
  BehaviorReport? getBehaviorReportForWeek(String weekKey) {
    final reports = getBehaviorReports();
    for (final r in reports) {
      if (r.weekKey == weekKey) return r;
    }
    return null;
  }

  /// 获取本周的行为报告
  BehaviorReport? getThisWeekReport() {
    final currentWeek = getCurrentWeekKey();
    return getBehaviorReportForWeek(currentWeek);
  }

  /// 获取上周的行为报告（相对于最新报告的上一周）
  BehaviorReport? getLastWeekReport() {
    final reports = getBehaviorReports();
    if (reports.length < 2) return null;
    reports.sort((a, b) => b.weekKey.compareTo(a.weekKey));
    return reports[1];
  }

  // ====== 重置应用 ======
  Future<void> resetAll() async {
    await _prefs.clear();
    _instance = null;
  }

  // ====== 数据导出 ======
  /// 导出所有用户数据为 JSON 格式
  Map<String, dynamic> exportAllData() {
    return {
      'exportTime': DateTime.now().toIso8601String(),
      'version': '1.0',
      'userStats': getUserStats().toJson(),
      'checkIns': getCheckIns().map((c) => c.toJson()).toList(),
      'badges': getBadges().map((b) => b.toJson()).toList(),
      'antiVision': getAntiVision(),
      'vision': getVision(),
      'yearGoal': getYearGoal(),
      'constraints': getConstraints(),
      'monthlyBoss': getMonthlyBoss()?.toJson(),
      'dailyLevers': getDailyLevers(),
      'pet': {
        'name': getPetName(),
        'type': getPetType(),
        'adoptDate': getPetAdoptDate()?.toIso8601String(),
        'appearanceLevel': getPetAppearanceLevel(),
        'moodValue': getPetMoodValue(),
        'coins': getPetCoins(),
        'equippedCostume': getEquippedCostume(),
        'equippedDecorations': getEquippedDecorations(),
        'ownedItems': getPetOwnedItems().map((o) => o.toJson()).toList(),
        'personality': getPetPersonality()?.toJson(),
        'memories': getPetMemories().map((m) => m.toJson()).toList(),
        'encouragementStats': getEncouragementStats().map(
          (k, v) => MapEntry(k.toString(), v.toJson()),
        ),
      },
      'encouragementRecords': getEncouragementRecords().map((r) => r.toJson()).toList(),
      'behaviorReports': getBehaviorReports().map((r) => r.toJson()).toList(),
      'lastAnalyticsWeek': getLastAnalyticsWeek(),
    };
  }

  /// 从 JSON 导入所有用户数据
  /// 返回是否成功
  Future<bool> importAllData(Map<String, dynamic> data) async {
    try {
      // 基础数据
      if (data['userStats'] != null) {
        final stats = UserStats.fromJson(data['userStats']);
        await saveUserStats(stats);
      }
      if (data['checkIns'] != null) {
        final checkIns = (data['checkIns'] as List)
            .map((e) => CheckIn.fromJson(e as Map<String, dynamic>))
            .toList();
        await saveCheckIns(checkIns);
      }
      if (data['badges'] != null) {
        final badges = (data['badges'] as List)
            .map((e) => AppBadge.fromJson(e as Map<String, dynamic>))
            .toList();
        await saveBadges(badges);
      }

      // 六组件
      if (data['antiVision'] != null) {
        await saveAntiVision(data['antiVision']);
      }
      if (data['vision'] != null) {
        await saveVision(data['vision']);
      }
      if (data['yearGoal'] != null) {
        await saveYearGoal(data['yearGoal']);
      }
      if (data['constraints'] != null) {
        await saveConstraints(data['constraints']);
      }
      if (data['monthlyBoss'] != null) {
        final boss = MonthlyBoss.fromJson(data['monthlyBoss']);
        await saveMonthlyBoss(boss);
      }
      if (data['dailyLevers'] != null) {
        final levers = (data['dailyLevers'] as List).map((e) {
          if (e is String) {
            return {'obstacle': '', 'plan': e};
          }
          if (e is Map) {
            return Map<String, String>.from(e.map((k, v) => MapEntry(k.toString(), v.toString())));
          }
          return <String, String>{'obstacle': '', 'plan': ''};
        }).toList();
        await saveDailyLevers(levers);
      }

      // 宠物数据
      if (data['pet'] != null) {
        final pet = data['pet'] as Map<String, dynamic>;
        if (pet['name'] != null) await savePetName(pet['name']);
        if (pet['type'] != null) await savePetType(pet['type']);
        if (pet['adoptDate'] != null) {
          final date = DateTime.tryParse(pet['adoptDate']);
          if (date != null) await savePetAdoptDate(date);
        }
        if (pet['appearanceLevel'] != null) {
          await savePetAppearanceLevel(pet['appearanceLevel']);
        }
        if (pet['moodValue'] != null) {
          await savePetMoodValue(pet['moodValue']);
        }
        if (pet['coins'] != null) {
          await savePetCoins(pet['coins']);
        }
        if (pet['equippedCostume'] != null) {
          await saveEquippedCostume(pet['equippedCostume']);
        }
        if (pet['equippedDecorations'] != null) {
          final decos = List<String>.from(pet['equippedDecorations']);
          await saveEquippedDecorations(decos);
        }
        if (pet['ownedItems'] != null) {
          final items = (pet['ownedItems'] as List)
              .map((e) => PetOwnedItem.fromJson(e))
              .toList();
          for (final item in items) {
            await addPetOwnedItem(item);
          }
        }
        if (pet['personality'] != null) {
          final personality = PetPersonality.fromJson(pet['personality']);
          await savePetPersonality(personality);
        }
        if (pet['memories'] != null) {
          final memories = (pet['memories'] as List)
              .map((e) => PetMemory.fromJson(e))
              .toList();
          for (final m in memories) {
            await addPetMemory(m);
          }
        }
      }

      // 激励记录
      if (data['encouragementRecords'] != null) {
        final records = (data['encouragementRecords'] as List)
            .map((e) => EncouragementRecord.fromJson(e as Map<String, dynamic>))
            .toList();
        await saveEncouragementRecords(records);
      }

      // 行为分析报告
      if (data['behaviorReports'] != null) {
        final reports = (data['behaviorReports'] as List)
            .map((e) => BehaviorReport.fromJson(e as Map<String, dynamic>))
            .toList();
        await _saveBehaviorReports(reports);
      }
      if (data['lastAnalyticsWeek'] != null) {
        await _prefs.setString(_keyLastAnalyticsWeek, data['lastAnalyticsWeek'] as String);
      }

      return true;
    } catch (e) {
      debugPrint('[StorageService] importAllData error: $e');
      return false;
    }
  }
}
