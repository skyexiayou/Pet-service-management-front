<template>
  <div class="pet-card">
    <!-- 宠物头像区域 -->
    <div class="pet-avatar-wrapper">
      <img 
        v-if="pet.localImage" 
        :src="pet.localImage" 
        :alt="pet.petName"
        class="pet-avatar-img"
      />
      <div v-else class="pet-avatar-emoji">
        <span class="avatar-emoji">{{ getAnimalEmoji(pet.breed) }}</span>
      </div>
    </div>

    <!-- 宠物信息区域 -->
    <div class="pet-info">
      <h3 class="pet-name">{{ pet.petName }}</h3>

      <div class="pet-details">
        <div class="pet-detail-item">
          <span class="detail-icon">🐾</span>
          <span class="detail-text">{{ pet.breed || '未知品种' }}</span>
        </div>

        <div class="pet-detail-item">
          <span class="detail-icon">{{ genderIcon }}</span>
          <span class="detail-text">{{ genderText }}</span>
        </div>
      </div>
    </div>

    <!-- 操作按钮区域 -->
    <div class="pet-actions">
      <button
          class="action-btn btn-detail"
          @click="$emit('detail', pet)"
          title="查看详情"
      >
        <span class="btn-icon">👁️</span>
        <span class="btn-text">详情</span>
      </button>
      <button
          class="action-btn btn-delete"
          @click="$emit('delete', pet)"
          title="删除宠物"
      >
        <span class="btn-icon">🗑️</span>
        <span class="btn-text">删除</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  pet: {
    type: Object,
    required: true
  }
})

defineEmits(['detail', 'delete'])

// 性别图标（替换乱码为标准emoji）
const genderIcon = computed(() => {
  switch (props.pet.gender) {
    case 'M': return '♂' // 公
    case 'F': return '♀' // 母
    default: return '❓' // 未知
  }
})

// 性别文本
const genderText = computed(() => {
  switch (props.pet.gender) {
    case 'M': return '公'
    case 'F': return '母'
    default: return '未知'
  }
})

// 根据品种返回对应emoji
const getAnimalEmoji = (breed) => {
  if (!breed) return '🐾'
  const breedLower = breed.toLowerCase()
  if (breedLower.includes('猫') || breedLower.includes('喵')) return '🐱'
  if (breedLower.includes('狗') || breedLower.includes('汪')) return '🐶'
  if (breedLower.includes('兔')) return '🐰'
  if (breedLower.includes('鸟')) return '🐦'
  if (breedLower.includes('鱼')) return '🐠'
  if (breedLower.includes('仓鼠')) return '🐹'
  return '🐾'
}
</script>

<style scoped>
.pet-card {
  background-color: #e3f2fd;
  border-radius: 12px;
  padding: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid #bbdefb;
}

.pet-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.pet-avatar-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  background: linear-gradient(135deg, #90caf9 0%, #64b5f6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.pet-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.pet-avatar-emoji {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-emoji {
  font-size: 5rem;
}

.pet-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
}

.pet-name {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1976d2;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pet-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.pet-detail-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: #424242;
}

.detail-icon {
  font-size: 1rem;
}

.detail-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pet-actions {
  display: flex;
  gap: 0;
  border-top: 1px solid #bbdefb;
}

.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  border: none;
  background-color: #fff;
  color: #424242;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:not(:last-child) {
  border-right: 1px solid #bbdefb;
}

.action-btn:hover {
  background-color: #f5f5f5;
}

.btn-detail:hover {
  color: #1976d2;
  background-color: #e3f2fd;
}

.btn-delete:hover {
  color: #d32f2f;
  background-color: #ffebee;
}

.btn-icon {
  font-size: 1rem;
}

/* 移动端适配 */
@media (max-width: 480px) {
  .btn-text {
    display: none;
  }

  .action-btn {
    padding: 0.5rem;
  }

  .avatar-emoji {
    font-size: 3rem;
  }
}
</style>