<template>
  <div v-if="visible" class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h3>{{ mode === 'edit' ? '编辑宠物' : '添加宠物' }}</h3>
        <button class="modal-close" @click="$emit('close')">&times;</button>
      </div>
      <div class="modal-body">
        <form @submit.prevent="handleSubmit">
          <!-- 图片上传 -->
          <div class="form-group">
            <label>宠物头像</label>
            <div class="image-upload-area">
              <div v-if="imagePreview" class="image-preview">
                <img :src="imagePreview" alt="预览" />
                <button type="button" class="remove-image" @click="removeImage">
                  &times;
                </button>
              </div>
              <div v-else class="upload-placeholder" @click="triggerFileInput">
                <span class="upload-icon">📷</span>
                <span class="upload-text">点击上传图片</span>
                <span class="upload-hint">支持 JPG、PNG、GIF、WebP格式 最大 5MB</span>
              </div>
              <input
                  ref="fileInput"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  @change="handleFileChange"
                  style="display: none"
              />
            </div>
            <div v-if="imageError" class="error-message">{{ imageError }}</div>
          </div>

          <!-- 宠物名称 -->
          <div class="form-group">
            <label for="petName">宠物名称 <span class="required">*</span></label>
            <input
                id="petName"
                v-model="formData.petName"
                type="text"
                required
                placeholder="请输入宠物名称"
            />
          </div>

          <!-- 品种 -->
          <div class="form-group">
            <label for="breed">品种 <span class="required">*</span></label>
            <input
                id="breed"
                v-model="formData.breed"
                type="text"
                required
                placeholder="请输入宠物品种"
            />
          </div>

          <!-- 性别 -->
          <div class="form-group">
            <label for="gender">性别 <span class="required">*</span></label>
            <select id="gender" v-model="formData.gender" required>
              <option value="">请选择性别</option>
              <option value="M">公</option>
              <option value="F">母</option>
            </select>
          </div>

          <!-- 出生日期 -->
          <div class="form-group">
            <label for="birthDate">出生日期</label>
            <input
                id="birthDate"
                v-model="formData.birthDate"
                type="date"
            />
          </div>

          <!-- 疫苗状态 -->
          <div class="form-group">
            <label for="vaccineStatus">疫苗状态</label>
            <input
                id="vaccineStatus"
                v-model="formData.vaccineStatus"
                type="text"
                placeholder="例如：已接种、未接种、已过期"
            />
          </div>

          <!-- 备注 -->
          <div class="form-group">
            <label for="remarks">备注</label>
            <textarea
                id="remarks"
                v-model="formData.remarks"
                rows="3"
                placeholder="请输入备注信息"
            ></textarea>
          </div>

          <!-- 操作按钮 -->
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="$emit('close')">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
              {{ isSubmitting ? '提交中...' : (mode === 'edit' ? '保存修改' : '添加宠物') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'

// ===================== 补充缺失的图片处理工具函数（可放到 src/utils/imageUpload.js） =====================
/**
 * 验证图片文件（类型/大小）
 * @param {File} file 上传的文件
 * @returns {Object} { valid: boolean, error: string }
 */
const validateImageFile = (file) => {
  // 允许的图片类型
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  // 最大5MB
  const maxSize = 5 * 1024 * 1024

  // 验证类型
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: '仅支持JPG、PNG、GIF、WebP格式的图片' }
  }

  // 验证大小
  if (file.size > maxSize) {
    return { valid: false, error: '图片大小不能超过5MB' }
  }

  return { valid: true, error: '' }
}

/**
 * 压缩图片（返回base64）
 * @param {File} file 原始文件
 * @param {number} maxWidth 最大宽度
 * @param {number} maxHeight 最大高度
 * @param {number} quality 压缩质量(0-1)
 * @returns {Promise<string>} 压缩后的base64
 */
const compressImage = async (file, maxWidth = 800, maxHeight = 800, quality = 0.8) => {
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

        // 计算缩放比例
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = width * ratio
          height = height * ratio
        }

        // 设置画布尺寸
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // 转换为base64
        const compressed = canvas.toDataURL(file.type, quality)
        resolve(compressed)
      }

      img.onerror = (err) => reject(err)
    }

    reader.onerror = (err) => reject(err)
  })
}

// ===================== 组件核心逻辑 =====================
const props = defineProps({
  pet: {
    type: Object,
    default: null
  },
  visible: {
    type: Boolean,
    default: false
  },
  mode: {
    type: String,
    default: 'add', // 'add' or 'edit'
    validator: (value) => ['add', 'edit'].includes(value)
  }
})

const emit = defineEmits(['close', 'save'])

// 表单数据
const formData = ref({
  petName: '',
  breed: '',
  gender: '',
  birthDate: '',
  vaccineStatus: '',
  remarks: '',
  localImage: '' // 本地存储的图片
})

// 上传相关
const fileInput = ref(null)
const imagePreview = ref('')
const imageError = ref('')
const isSubmitting = ref(false) // 提交状态（防止重复提交）

// 编辑模式下初始化表单
watch(() => [props.pet, props.mode], ([newPet, newMode]) => {
  if (newPet && newMode === 'edit') {
    formData.value = {
      petName: newPet.petName || '',
      breed: newPet.breed || '',
      gender: newPet.gender || '',
      birthDate: newPet.birthDate ? formatDateForInput(newPet.birthDate) : '',
      vaccineStatus: newPet.vaccineStatus || '',
      remarks: newPet.remarks || '',
      localImage: newPet.localImage || ''
    }
    imagePreview.value = newPet.localImage || ''
  }
}, { immediate: true })

// 弹窗关闭时重置表单
watch(() => props.visible, (newVisible) => {
  if (!newVisible) {
    resetForm()
  } else if (newVisible && props.mode === 'add') {
    resetForm()
  }
})

// 格式化日期为input[type="date"]格式（YYYY-MM-DD）
const formatDateForInput = (dateString) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return '' // 无效日期返回空
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  } catch (e) {
    return ''
  }
}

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

  imageError.value = ''

  // 验证文件
  const validation = validateImageFile(file)
  if (!validation.valid) {
    imageError.value = validation.error
    return
  }

  try {
    // 压缩图片
    const compressedBase64 = await compressImage(file, 800, 800, 0.8)
    imagePreview.value = compressedBase64
    formData.value.localImage = compressedBase64
  } catch (error) {
    console.error('图片压缩失败:', error)
    imageError.value = '图片压缩失败，请重新上传'
  }
}

// 移除图片
const removeImage = () => {
  imagePreview.value = ''
  formData.value.localImage = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 表单提交（增加前端验证）
const handleSubmit = async () => {
  // 基础必填项验证
  if (!formData.value.petName.trim()) {
    imageError.value = '请输入宠物名称'
    return
  }
  if (!formData.value.breed.trim()) {
    imageError.value = '请输入宠物品种'
    return
  }
  if (!formData.value.gender) {
    imageError.value = '请选择宠物性别'
    return
  }

  isSubmitting.value = true
  try {
    // 提交数据给父组件
    emit('save', { ...formData.value })
    // 提交成功后关闭弹窗（可由父组件控制，这里可选）
    // emit('close')
  } catch (error) {
    console.error('提交失败:', error)
    imageError.value = '提交失败，请重试'
  } finally {
    isSubmitting.value = false
  }
}

// 重置表单
const resetForm = () => {
  formData.value = {
    petName: '',
    breed: '',
    gender: '',
    birthDate: '',
    vaccineStatus: '',
    remarks: '',
    localImage: ''
  }
  imagePreview.value = ''
  imageError.value = ''
  isSubmitting.value = false
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}
</script>

<style scoped>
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

.modal-content {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto; /* 仅纵向滚动 */
  animation: modalFadeIn 0.3s ease-out;
}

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

.modal-body {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #424242;
  font-size: 0.9rem;
}

.required {
  color: #d32f2f;
  margin-left: 2px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 0.9rem;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #1976d2;
  box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.1);
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
  font-family: inherit;
}

/* 图片上传区域 */
.image-upload-area {
  width: 100%;
}

.image-preview {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.remove-image:hover {
  background-color: rgba(0, 0, 0, 0.8);
}

.upload-placeholder {
  width: 200px;
  height: 200px;
  margin: 0 auto;
  border: 2px dashed #e0e0e0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.upload-placeholder:hover {
  border-color: #1976d2;
  background-color: #f8fbff;
}

.upload-icon {
  font-size: 3rem;
}

.upload-text {
  font-size: 0.9rem;
  color: #424242;
  font-weight: 500;
}

.upload-hint {
  font-size: 0.75rem;
  color: #757575;
  text-align: center;
  padding: 0 1rem;
}

.error-message {
  margin-top: 0.5rem;
  color: #d32f2f;
  font-size: 0.875rem;
}

.modal-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid #e0e0e0;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 100px;
}

.btn-primary {
  background-color: #1976d2;
  color: white;
}

.btn-primary:hover {
  background-color: #1565c0;
}

.btn-primary:disabled {
  background-color: #90caf9;
  cursor: not-allowed;
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #424242;
}

.btn-secondary:hover {
  background-color: #e0e0e0;
}

/* 移动端适配 */
@media (max-width: 480px) {
  .modal-content {
    max-width: 95%;
  }

  .image-preview, .upload-placeholder {
    width: 180px;
    height: 180px;
  }

  .upload-icon {
    font-size: 2.5rem;
  }

  .modal-actions {
    flex-direction: column-reverse;
    gap: 0.75rem;
  }

  .btn {
    width: 100%;
  }
}
</style>