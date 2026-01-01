<template>
  <div v-if="visible" class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h3>{{ pet.petName }} - 详细信息</h3>
        <button class="modal-close" @click="$emit('close')">&times;</button>
      </div>
      <div class="modal-body">
        <div class="detail-layout">
          <!-- 宠物头像（可点击上传） -->
          <div class="detail-avatar" @click="triggerFileInput" :title="pet.localImage ? '点击更换图片' : '点击添加图片'">
            <img
                v-if="currentImage"
                :src="currentImage"
                :alt="pet.petName"
                class="avatar-img"
            />
            <div v-else class="avatar-placeholder">
              <span class="avatar-emoji">{{ getAnimalEmoji(pet.breed) }}</span>
            </div>
            <!-- 上传提示遮罩 -->
            <div class="upload-overlay">
              <span class="upload-icon">📷</span>
              <span class="upload-text">{{ currentImage ? '更换图片' : '添加图片' }}</span>
            </div>
            <!-- 隐藏的文件输入 -->
            <input
                ref="fileInput"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                @change="handleFileChange"
                style="display: none"
            />
          </div>
          <!-- 上传状态提示 -->
          <div v-if="uploadMessage" :class="['upload-message', uploadStatus]">
            {{ uploadMessage }}
          </div>

          <!-- 宠物详细信息 -->
          <div class="detail-info">
            <div class="info-item">
              <span class="info-label">宠物ID：</span>
              <span class="info-value">{{ pet.petId }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">宠物名：</span>
              <span class="info-value">{{ pet.petName }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">品种：</span>
              <span class="info-value">{{ pet.breed || '未知' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">性别：</span>
              <span class="info-value">{{ genderText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">出生日期：</span>
              <span class="info-value">{{ formatDate(pet.birthDate) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">年龄：</span>
              <span class="info-value">{{ calculateAge(pet.birthDate) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">疫苗状态：</span>
              <span class="info-value">{{ pet.vaccineStatus || '未记录' }}</span>
            </div>
            <div v-if="pet.remarks" class="info-item full-width">
              <span class="info-label">备注：</span>
              <span class="info-value">{{ pet.remarks }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { savePetImage } from '../../utils/petImageStorage'

// 定义组件属性
const props = defineProps({
  pet: {
    type: Object,
    required: true,
    default: () => ({}) // 增加默认值，避免空值报错
  },
  visible: {
    type: Boolean,
    default: false
  }
})

// 定义事件
const emit = defineEmits(['close', 'imageUpdated'])

// 文件输入引用
const fileInput = ref(null)
// 当前显示的图片（可能是新上传的）
const currentImage = ref('')
// 上传状态消息
const uploadMessage = ref('')
const uploadStatus = ref('') // 'success' or 'error'

// 监听pet变化，更新当前图片
watch(() => props.pet, (newPet) => {
  currentImage.value = newPet?.localImage || ''
  uploadMessage.value = ''
}, { immediate: true })

// 监听弹窗关闭，重置状态
watch(() => props.visible, (newVisible) => {
  if (!newVisible) {
    uploadMessage.value = ''
    uploadStatus.value = ''
  }
})

// 触发文件选择
const triggerFileInput = () => {
  if (fileInput.value) {
    fileInput.value.click()
  }
}

// 处理文件选择
const handleFileChange = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  // 验证文件类型
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    uploadMessage.value = '仅支持JPG、PNG、GIF、WebP格式'
    uploadStatus.value = 'error'
    return
  }

  // 验证文件大小（最大5MB）
  if (file.size > 5 * 1024 * 1024) {
    uploadMessage.value = '图片大小不能超过5MB'
    uploadStatus.value = 'error'
    return
  }

  try {
    // 压缩并转换为base64
    const compressedBase64 = await compressImage(file, 800, 800, 0.8)
    
    // 保存到localStorage
    if (props.pet.petId) {
      const success = savePetImage(props.pet.petId, compressedBase64)
      if (success) {
        currentImage.value = compressedBase64
        uploadMessage.value = '图片上传成功！'
        uploadStatus.value = 'success'
        // 通知父组件图片已更新
        emit('imageUpdated', { petId: props.pet.petId, image: compressedBase64 })
      } else {
        uploadMessage.value = '保存失败，请重试'
        uploadStatus.value = 'error'
      }
    }
  } catch (error) {
    console.error('图片处理失败:', error)
    uploadMessage.value = '图片处理失败，请重试'
    uploadStatus.value = 'error'
  }

  // 清空input，允许重复选择同一文件
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 压缩图片
const compressImage = (file, maxWidth = 800, maxHeight = 800, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)

    reader.onload = (e) => {
      const img = new Image()
      img.src = e.target.result

      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = width * ratio
          height = height * ratio
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        resolve(canvas.toDataURL(file.type, quality))
      }

      img.onerror = reject
    }

    reader.onerror = reject
  })
}

// 性别文本转换（M=公，F=母）
const genderText = computed(() => {
  switch (props.pet.gender) {
    case 'M': return '公'
    case 'F': return '母'
    default: return '未知'
  }
})

// 根据宠物品种匹配对应emoji
const getAnimalEmoji = (breed) => {
  if (!breed) return '🐾'
  const breedLower = breed.toLowerCase()
  // 匹配常见宠物品种关键词
  if (breedLower.includes('狗') || breedLower.includes('犬') || breedLower.includes('dog')) return '🐶'
  if (breedLower.includes('猫') || breedLower.includes('咪') || breedLower.includes('cat')) return '🐱'
  if (breedLower.includes('兔') || breedLower.includes('rabbit')) return '🐰'
  if (breedLower.includes('鸟') || breedLower.includes('bird')) return '🐦'
  if (breedLower.includes('鱼') || breedLower.includes('fish')) return '🐠'
  if (breedLower.includes('仓鼠') || breedLower.includes('hamster')) return '🐹'
  return '🐾' // 默认宠物图标
}

// 格式化日期（兼容空值+统一格式）
const formatDate = (dateString) => {
  if (!dateString) return '未知'
  try {
    const date = new Date(dateString)
    // 验证日期有效性
    if (isNaN(date.getTime())) return '未知'
    // 格式化为 yyyy-mm-dd
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  } catch (e) {
    return '未知'
  }
}

// 计算宠物年龄（更精准的计算逻辑）
const calculateAge = (birthDate) => {
  if (!birthDate) return '未知'
  try {
    const birth = new Date(birthDate)
    if (isNaN(birth.getTime())) return '未知'

    const now = new Date()
    let years = now.getFullYear() - birth.getFullYear()
    const monthDiff = now.getMonth() - birth.getMonth()
    const dayDiff = now.getDate() - birth.getDate()

    // 未到生日则年份减1
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      years--
    }

    // 计算月份
    let months = 0
    if (years < 0) {
      // 小于1岁，计算月龄
      months = Math.floor((now - birth) / (1000 * 60 * 60 * 24 * 30))
      if (months === 0) {
        const days = Math.floor((now - birth) / (1000 * 60 * 60 * 24))
        return `${days}天`
      }
      return `${months}个月`
    } else {
      // 大于等于1岁，显示岁+月
      const months = monthDiff >= 0 ? monthDiff : 12 + monthDiff
      return months > 0 ? `${years}岁${months}个月` : `${years}岁`
    }
  } catch (e) {
    return '未知'
  }
}
</script>

<style scoped>
/* 遮罩层 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 1rem;
}

/* 弹窗内容 */
.modal-content {
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  animation: modalFadeIn 0.3s ease-out;
}

/* 弹窗淡入动画 */
@keyframes modalFadeIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 弹窗头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
  background-color: #e3f2fd;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  color: #1976d2;
  font-weight: 600;
}

/* 关闭按钮 */
.modal-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: #757575;
  padding: 0;
  line-height: 1;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.modal-close:hover {
  background-color: rgba(0, 0, 0, 0.05);
  color: #424242;
}

/* 弹窗主体 */
.modal-body {
  padding: 1.5rem;
}

/* 布局容器 */
.detail-layout {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* 宠物头像 */
.detail-avatar {
  width: 100%;
  max-width: 300px;
  aspect-ratio: 1/1;
  margin: 0 auto;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 头像占位符 */
.avatar-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #90caf9 0%, #64b5f6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-emoji {
  font-size: 8rem;
}

/* 上传遮罩层 */
.upload-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  opacity: 0;
  transition: opacity 0.3s ease;
  cursor: pointer;
}

.detail-avatar {
  position: relative;
  cursor: pointer;
}

.detail-avatar:hover .upload-overlay {
  opacity: 1;
}

.upload-overlay .upload-icon {
  font-size: 3rem;
}

.upload-overlay .upload-text {
  color: white;
  font-size: 1rem;
  font-weight: 500;
}

/* 上传状态消息 */
.upload-message {
  text-align: center;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

.upload-message.success {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.upload-message.error {
  background-color: #ffebee;
  color: #c62828;
}

/* 信息网格 */
.detail-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

/* 全屏宽的信息项（如备注） */
.info-item.full-width {
  grid-column: 1 / -1;
}

/* 信息标签/值样式 */
.info-label {
  font-size: 0.875rem;
  color: #757575;
  font-weight: 500;
}

.info-value {
  font-size: 1rem;
  color: #424242;
  word-break: break-word;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .detail-info {
    grid-template-columns: 1fr;
  }

  .avatar-emoji {
    font-size: 6rem;
  }
}
</style>