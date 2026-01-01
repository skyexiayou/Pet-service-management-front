<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h3>{{ mode === 'add' ? '添加商品' : '编辑商品' }}</h3>
        <button class="close-btn" @click="handleClose">×</button>
      </div>

      <div class="modal-body">
        <form @submit.prevent="handleSubmit">
          <!-- 商品图片 -->
          <div class="form-group">
            <label>商品图片</label>
            <div class="image-upload-area" @click="triggerFileInput">
              <input
                  ref="fileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  @change="handleImageSelect"
                  style="display: none"
              />
              <!-- 图片预览区 -->
              <div v-if="imagePreview" class="image-preview">
                <img :src="imagePreview" alt="商品图片预览" />
                <button type="button" class="remove-image" @click.stop="removeImage">×</button>
              </div>
              <!-- 上传占位区 -->
              <div v-else class="upload-placeholder">
                <span class="upload-icon">📷</span>
                <span class="upload-text">点击上传图片</span>
                <span class="upload-hint">支持 JPG、PNG、GIF、WebP 格式</span>
              </div>
            </div>
          </div>

          <!-- 商品名称 -->
          <div class="form-group">
            <label for="productName">商品名称 <span class="required">*</span></label>
            <input
                type="text"
                id="productName"
                v-model="formData.productName"
                placeholder="请输入商品名称"
                required
                maxlength="100"
            />
          </div>

          <!-- 商品类型 -->
          <div class="form-group">
            <label for="productType">商品类型 <span class="required">*</span></label>
            <select id="productType" v-model="formData.productType" required>
              <option value="">请选择类型</option>
              <option value="食品">食品</option>
              <option value="用品">用品</option>
              <option value="洗护">洗护</option>
              <option value="玩具">玩具</option>
              <option value="药品">药品</option>
              <option value="其他">其他</option>
            </select>
          </div>

          <!-- 供应商 -->
          <div class="form-group">
            <label for="supplier">供应商</label>
            <input
                type="text"
                id="supplier"
                v-model="formData.supplier"
                placeholder="请输入供应商名称"
                maxlength="100"
            />
          </div>

          <!-- 价格和库存 -->
          <div class="form-row">
            <div class="form-group">
              <label for="price">价格 <span class="required">*</span></label>
              <input
                  type="number"
                  id="price"
                  v-model.number="formData.price"
                  placeholder="0.00"
                  step="0.01"
                  min="0.01"
                  required
              />
            </div>
            <div class="form-group">
              <label for="storeStock">库存 <span class="required">*</span></label>
              <input
                  type="number"
                  id="storeStock"
                  v-model.number="formData.storeStock"
                  placeholder="0"
                  min="0"
                  required
              />
            </div>
          </div>

          <!-- 上架状态 -->
          <div class="form-group">
            <label for="shelfStatus">上架状态</label>
            <select id="shelfStatus" v-model="formData.shelfStatus">
              <option value="上架">上架</option>
              <option value="下架">下架</option>
              <option value="缺货">缺货</option>
            </select>
          </div>

          <!-- 门店选择（仅添加时显示） -->
          <div v-if="mode === 'add'" class="form-group">
            <label for="storeId">所属门店 <span class="required">*</span></label>
            <select id="storeId" v-model="formData.storeId" required>
              <option value="">请选择门店</option>
              <option v-for="store in stores" :key="store.storeId" :value="store.storeId">
                {{ store.storeName }}
              </option>
            </select>
          </div>

          <!-- 操作按钮 -->
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
              {{ isSubmitting ? '提交中...' : '保存' }}
            </button>
            <button type="button" class="btn btn-secondary" @click="handleClose">取消</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { storeAPI } from '../../api/api.js'
import { compressAndConvertToBase64 } from '../../utils/productImageStorage.js'

// 定义组件属性
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  product: {
    type: Object,
    default: null
  },
  mode: {
    type: String,
    default: 'add' // 'add' 新增 / 'edit' 编辑
  }
})

// 定义组件事件
const emit = defineEmits(['close', 'save'])

// 表单数据
const formData = ref({
  productName: '',
  productType: '',
  supplier: '',
  price: null,
  storeStock: 0,
  shelfStatus: '上架',
  storeId: null
})

// 图片相关
const fileInput = ref(null)
const imagePreview = ref(null)
const imageBase64 = ref(null)
const isImageUploading = ref(false) // 图片上传加载状态

// 门店列表
const stores = ref([])

// 提交状态
const isSubmitting = ref(false)

/**
 * 加载门店列表
 */
const loadStores = async () => {
  try {
    const response = await storeAPI.getStores()
    // 兼容不同的返回数据格式
    if (response.code === 200 && response.data) {
      stores.value = Array.isArray(response.data.list)
          ? response.data.list
          : Array.isArray(response.data)
              ? response.data
              : []
    }
  } catch (error) {
    console.error('加载门店列表失败:', error)
    alert('加载门店列表失败，请刷新页面重试')
  }
}

/**
 * 监听product变化，编辑模式下回显数据
 */
watch(() => props.product, (newProduct) => {
  if (newProduct && props.mode === 'edit') {
    formData.value = {
      productName: newProduct.productName || '',
      productType: newProduct.productType || '',
      supplier: newProduct.supplier || '',
      price: newProduct.price || null,
      storeStock: newProduct.storeStock || 0,
      shelfStatus: newProduct.shelfStatus || '上架',
      storeId: newProduct.storeId || null
    }
    // 回显商品图片
    imagePreview.value = newProduct.localImage || null
    imageBase64.value = newProduct.localImage || null
  }
}, { immediate: true, deep: true })

/**
 * 监听visible变化，新增模式下重置表单
 */
watch(() => props.visible, (newVisible) => {
  if (newVisible && props.mode === 'add') {
    resetForm()
  }
})

/**
 * 重置表单
 */
const resetForm = () => {
  formData.value = {
    productName: '',
    productType: '',
    supplier: '',
    price: null,
    storeStock: 0,
    shelfStatus: '上架',
    storeId: null
  }
  imagePreview.value = null
  imageBase64.value = null
}

/**
 * 触发文件选择框
 */
const triggerFileInput = () => {
  if (!isImageUploading.value) {
    fileInput.value?.click()
  }
}

/**
 * 处理图片选择和压缩
 * @param {Event} event - 文件选择事件
 */
const handleImageSelect = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  isImageUploading.value = true
  try {
    // 压缩图片（宽度600px，质量0.8）
    const base64 = await compressAndConvertToBase64(file, 600, 0.8)
    imagePreview.value = base64
    imageBase64.value = base64
  } catch (error) {
    console.error('图片处理失败:', error)
    alert(`图片处理失败：${error.message}`)
  } finally {
    isImageUploading.value = false
    // 重置input值，避免重复选择同一文件不触发change事件
    event.target.value = ''
  }
}

/**
 * 移除图片
 */
const removeImage = () => {
  imagePreview.value = null
  imageBase64.value = null
}

/**
 * 关闭弹窗
 */
const handleClose = () => {
  emit('close')
}

/**
 * 表单提交
 */
const handleSubmit = async () => {
  // 表单验证
  const validateResult = validateForm()
  if (!validateResult.valid) {
    alert(validateResult.message)
    return
  }

  isSubmitting.value = true
  try {
    const saveData = {
      ...formData.value,
      // 补充商品ID（编辑模式）
      ...(props.mode === 'edit' && props.product ? { productId: props.product.productId } : {}),
      localImage: imageBase64.value
    }
    // 触发保存事件，交给父组件处理
    emit('save', saveData)
  } catch (error) {
    console.error('提交表单失败:', error)
    alert('提交失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}

/**
 * 表单验证
 * @returns {Object} 验证结果 { valid: boolean, message: string }
 */
const validateForm = () => {
  // 商品名称验证
  if (!formData.value.productName?.trim()) {
    return { valid: false, message: '请输入商品名称' }
  }
  // 商品类型验证
  if (!formData.value.productType) {
    return { valid: false, message: '请选择商品类型' }
  }
  // 价格验证
  if (!formData.value.price || formData.value.price <= 0) {
    return { valid: false, message: '请输入有效的价格（大于0）' }
  }
  // 库存验证
  if (formData.value.storeStock === null || formData.value.storeStock < 0) {
    return { valid: false, message: '请输入有效的库存数量（大于等于0）' }
  }
  // 新增模式下门店验证
  if (props.mode === 'add' && !formData.value.storeId) {
    return { valid: false, message: '请选择所属门店' }
  }
  return { valid: true, message: '' }
}

// 组件挂载时加载门店列表
onMounted(() => {
  loadStores()
})
</script>

<style scoped>
/* 弹窗遮罩层 */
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
  backdrop-filter: blur(2px); /* 毛玻璃效果，提升体验 */
}

/* 弹窗内容 */
.modal-content {
  background-color: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15); /* 阴影提升层次感 */
}

/* 弹窗头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  color: #4CAF50;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #999;
  line-height: 1;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
}

/* 弹窗主体 */
.modal-body {
  padding: 20px;
}

/* 表单样式 */
.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

/* 必填项标记 */
.required {
  color: #f44336;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}

/* 输入框聚焦样式 */
.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #4CAF50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

/* 行内表单 */
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

/* 图片上传区域 */
.image-upload-area {
  border: 2px dashed #ddd;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

/* 上传区域hover状态 */
.image-upload-area:hover {
  border-color: #4CAF50;
  background-color: #f9fff9;
}

/* 上传占位符 */
.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #666;
}

.upload-icon {
  font-size: 40px;
  margin-bottom: 8px;
}

.upload-text {
  font-size: 14px;
}

.upload-hint {
  font-size: 12px;
  color: #999;
}

/* 图片预览 */
.image-preview {
  position: relative;
  width: 100%;
  max-width: 200px;
  margin: 0 auto;
}

.image-preview img {
  width: 100%;
  height: auto;
  border-radius: 8px;
  object-fit: cover; /* 保持图片比例 */
}

/* 移除图片按钮 */
.remove-image {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background-color: #f44336;
  color: white;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.remove-image:hover {
  background-color: #d32f2f;
}

/* 表单操作按钮 */
.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

/* 主按钮 */
.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #43a047;
}

.btn-primary:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}

/* 次要按钮 */
.btn-secondary {
  background-color: #f5f5f5;
  color: #666;
}

.btn-secondary:hover {
  background-color: #e0e0e0;
}

/* 图片上传加载中样式 */
.image-upload-area::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #4CAF50;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
  content: '处理中...';
}

.image-upload-area.loading::after {
  opacity: 1;
  pointer-events: auto;
}
</style>