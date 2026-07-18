import 'package:flutter/material.dart';
import '../theme/app_theme.dart';
import '../models/pet_models.dart';
import '../utils/storage_service.dart';

/// 宠物记忆管理页面
/// MemPalace 风格 - 按翼楼分类展示所有记忆
class PetMemoryScreen extends StatefulWidget {
  const PetMemoryScreen({super.key});

  @override
  State<PetMemoryScreen> createState() => _PetMemoryScreenState();
}

class _PetMemoryScreenState extends State<PetMemoryScreen> {
  late StorageService _storage;
  bool _isLoading = true;
  List<PetMemory> _allMemories = [];
  List<PetMemory> _filteredMemories = [];
  MemoryWing? _selectedWing;
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    _storage = await StorageService.getInstance();
    _allMemories = _storage.getPetMemories();
    _filteredMemories = List.from(_allMemories);
    setState(() => _isLoading = false);
  }

  void _filterMemories() {
    final query = _searchController.text.toLowerCase();
    _filteredMemories = _allMemories.where((m) {
      final matchesWing = _selectedWing == null || m.wing == _selectedWing;
      final matchesQuery = query.isEmpty ||
          m.content.toLowerCase().contains(query) ||
          (m.summary?.toLowerCase().contains(query) ?? false) ||
          m.tags.any((t) => t.name.toLowerCase().contains(query));
      return matchesWing && matchesQuery;
    }).toList();
    setState(() {});
  }

  Future<void> _deleteMemory(PetMemory memory) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.cardBackground,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('删除记忆'),
        content: const Text('确定要删除这条记忆吗？此操作不可撤销。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('取消'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('删除'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await _storage.removePetMemory(memory.id);
      _allMemories = _storage.getPetMemories();
      _filterMemories();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('记忆已删除'), backgroundColor: Colors.red),
        );
      }
    }
  }

  String _getWingName(MemoryWing wing) {
    switch (wing) {
      case MemoryWing.identity:
        return '身份认知';
      case MemoryWing.aspiration:
        return '目标愿景';
      case MemoryWing.milestone:
        return '里程碑';
      case MemoryWing.lesson:
        return '经验教训';
      case MemoryWing.preference:
        return '偏好习惯';
    }
  }

  IconData _getWingIcon(MemoryWing wing) {
    switch (wing) {
      case MemoryWing.identity:
        return Icons.person;
      case MemoryWing.aspiration:
        return Icons.flag;
      case MemoryWing.milestone:
        return Icons.emoji_events;
      case MemoryWing.lesson:
        return Icons.lightbulb;
      case MemoryWing.preference:
        return Icons.favorite;
    }
  }

  Color _getWingColor(MemoryWing wing) {
    switch (wing) {
      case MemoryWing.identity:
        return Colors.purple;
      case MemoryWing.aspiration:
        return Colors.teal;
      case MemoryWing.milestone:
        return Colors.amber;
      case MemoryWing.lesson:
        return Colors.blue;
      case MemoryWing.preference:
        return Colors.pink;
    }
  }

  String _formatDate(DateTime date) {
    return '${date.year}/${date.month.toString().padLeft(2, '0')}/${date.day.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.background,
        title: const Text('记忆宫殿'),
        centerTitle: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
          : Column(
              children: [
                _buildSearchBar(),
                _buildWingFilter(),
                Expanded(child: _buildMemoryList()),
              ],
            ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
      child: Container(
        height: 40,
        decoration: BoxDecoration(
          color: AppColors.cardBackground,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.textLight.withOpacity(0.3)),
        ),
        child: TextField(
          controller: _searchController,
          onChanged: (_) => _filterMemories(),
          decoration: const InputDecoration(
            hintText: '搜索记忆...',
            hintStyle: TextStyle(fontSize: 14, color: AppColors.textLight),
            prefixIcon: Icon(Icons.search, size: 18, color: AppColors.textLight),
            border: InputBorder.none,
            contentPadding: EdgeInsets.symmetric(vertical: 10),
          ),
          style: const TextStyle(fontSize: 14, color: AppColors.textPrimary),
        ),
      ),
    );
  }

  Widget _buildWingFilter() {
    final wings = MemoryWing.values;
    return SizedBox(
      height: 36,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        children: [
          _buildFilterChip(null, '全部', Icons.all_inclusive),
          ...wings.map((wing) => _buildFilterChip(wing, _getWingName(wing), _getWingIcon(wing))),
        ],
      ),
    );
  }

  Widget _buildFilterChip(MemoryWing? wing, String label, IconData icon) {
    final isSelected = _selectedWing == wing;
    final color = wing != null ? _getWingColor(wing) : AppColors.primary;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: GestureDetector(
        onTap: () {
          setState(() => _selectedWing = wing);
          _filterMemories();
        },
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: isSelected ? color.withOpacity(0.15) : AppColors.cardBackground,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isSelected ? color : AppColors.textLight.withOpacity(0.3),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: isSelected ? color : AppColors.textSecondary),
              const SizedBox(width: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                  color: isSelected ? color : AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMemoryList() {
    if (_filteredMemories.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.memory, size: 48, color: AppColors.textLight.withOpacity(0.5)),
            const SizedBox(height: 12),
            Text(
              _allMemories.isEmpty ? '还没有记忆，和宠物多聊聊吧~' : '没有找到相关记忆',
              style: const TextStyle(color: AppColors.textSecondary, fontSize: 14),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _filteredMemories.length,
      itemBuilder: (ctx, index) {
        final memory = _filteredMemories[index];
        return _buildMemoryCard(memory);
      },
    );
  }

  Widget _buildMemoryCard(PetMemory memory) {
    final wingColor = _getWingColor(memory.wing);
    return Dismissible(
      key: Key(memory.id),
      direction: DismissDirection.endToStart,
      background: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 20),
        color: Colors.red,
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      onDismissed: (_) => _deleteMemory(memory),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(
          color: AppColors.cardBackground,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: wingColor.withOpacity(0.2)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.03),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: wingColor.withOpacity(0.15),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(_getWingIcon(memory.wing), size: 14, color: wingColor),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    _getWingName(memory.wing),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: wingColor,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    _formatDate(memory.createdAt),
                    style: const TextStyle(fontSize: 11, color: AppColors.textLight),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                memory.summary ?? memory.content,
                style: const TextStyle(
                  fontSize: 14,
                  color: AppColors.textPrimary,
                  height: 1.4,
                ),
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
              ),
              if (memory.tags.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  spacing: 4,
                  runSpacing: 4,
                  children: memory.tags.take(3).map((tag) {
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: wingColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '#${tag.name}',
                        style: TextStyle(fontSize: 10, color: wingColor),
                      ),
                    );
                  }).toList(),
                ),
              ],
              if (memory.isPermanent) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    Icon(Icons.star, size: 12, color: Colors.amber[600]),
                    const SizedBox(width: 4),
                    Text(
                      '永久记忆',
                      style: TextStyle(fontSize: 10, color: Colors.amber[700]),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
