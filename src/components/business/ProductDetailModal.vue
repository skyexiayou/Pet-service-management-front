<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h3>商品详情</h3>
        <button class="close-btn" @click="handleClose">×</button>
      </div>

      <div class="modal-body">
        <!-- 商品图片 -->
        <div class="product-image">
          <img
              :src="displayImage"
              :alt="product?.productName || '商品图片'"
              @error="handleImageError"
              loading="lazy"
          />
        </div>

        <!-- 商品信息 -->
        <div class="product-info">
          <h2 class="product-name">{{ product?.productName || '未命名商品' }}</h2>

          <div class="product-price">
            <span class="price-label">价格</span>
            <span class="price-value">¥{{ formatPrice(product?.price) }}</span>
          </div>

          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">类型</span>
              <span class="info-value type-badge">{{ product?.productType || '未知' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">库存</span>
              <span class="info-value" :class="{ 'low-stock': product?.storeStock <= 10 }">
                {{ product?.storeStock || 0 }} 件
                <span v-if="product?.storeStock <= 10 && product?.storeStock > 0" class="stock-tip">（库存紧张）</span>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">状态</span>
              <span class="info-value" :class="statusClass">
                {{ getStatusText(product?.shelfStatus) }}
              </span>
            </div>
            <div class="info-item" v-if="product?.supplier">
              <span class="info-label">供应商</span>
              <span class="info-value">{{ product.supplier }}</span>
            </div>
            <div class="info-item" v-if="product?.storeName">
              <span class="info-label">门店</span>
              <span class="info-value">{{ product.storeName }}</span>
            </div>
          </div>
        </div>

        <!-- 操作按钮（非管理员可见） -->
        <div class="modal-actions" v-if="!isAdmin">
          <div class="quantity-selector">
            <button class="qty-btn" @click="decreaseQty" :disabled="quantity <= 1">-</button>
            <input
                type="number"
                v-model.number="quantity"
                min="1"
                :max="product?.storeStock || 1"
                @input="handleQtyInput"
            />
            <button class="qty-btn" @click="increaseQty" :disabled="quantity >= (product?.storeStock || 1)">+</button>
          </div>
          <button
              class="btn btn-primary btn-add-cart"
              @click="handleAddToCart"
              :disabled="!isAvailable"
          >
            {{ getAddCartText() }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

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
  isAdmin: {
    type: Boolean,
    default: false
  }
})

// 定义组件事件
const emit = defineEmits(['close', 'add-to-cart'])

// 购买数量
const quantity = ref(1)

// 默认占位图片（无图片时显示）
const defaultImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSI0MDAiIGZpbGw9IiNGNUY1RjUiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI0JEQkRCRCIgZm9udC1zaXplPSI2MCI+商品图片</text></svg>'

/**
 * 显示的图片（优先本地图片 → 远程图片 → 默认图片）
 */
const displayImage = computed(() => {
  if (!props.product) return defaultImage
  return props.product.localImage || props.product.imageUrl || defaultImage
})

/**
 * 是否可购买（上架状态 + 库存>0）
 */
const isAvailable = computed(() => {
  if (!props.product) return false
  const isOnShelf = ['上架', '在架'].includes(props.product.shelfStatus)
  return isOnShelf && props.product.storeStock > 0
})

/**
 * 状态样式类
 */
const statusClass = computed(() => {
  if (!props.product) return ''
  const shelfStatus = props.product.shelfStatus
  const isOnShelf = ['上架', '在架'].includes(shelfStatus)
  
  if (isOnShelf) {
    return props.product.storeStock > 0 ? 'status-on' : 'status-out'
  } else if (shelfStatus === '下架') {
    return 'status-off'
  } else if (shelfStatus === '缺货') {
    return 'status-out'
  }
  return ''
})

/**
 * 监听弹窗显示状态，重置购买数量
 */
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    quantity.value = 1
  }
}, { immediate: true })

/**
 * 格式化价格（保留2位小数）
 * @param {number} price - 价格
 * @returns {string} 格式化后的价格
 */
const formatPrice = (price) => {
  if (price === null || price === undefined || isNaN(price)) return '0.00'
  return Number(price).toFixed(2)
}

/**
 * 图片加载失败处理
 * @param {Event} e - 图片错误事件
 */
const handleImageError = (e) => {
  e.target.src = defaultImage
}

/**
 * 减少购买数量
 */
const decreaseQty = () => {
  if (quantity.value > 1) {
    quantity.value--
  }
}

/**
 * 增加购买数量
 */
const increaseQty = () => {
  const maxQty = props.product?.storeStock || 1
  if (quantity.value < maxQty) {
    quantity.value++
  }
}

/**
 * 手动输入数量处理（限制边界值）
 */
const handleQtyInput = () => {
  const maxQty = props.product?.storeStock || 1
  // 小于1则设为1
  if (quantity.value < 1) {
    quantity.value = 1
  }
  // 大于库存则设为库存最大值
  if (quantity.value > maxQty) {
    quantity.value = maxQty
  }
}

/**
 * 关闭弹窗
 */
const handleClose = () => {
  emit('close')
}

/**
 * 加入购物车
 */
const handleAddToCart = () => {
  if (isAvailable.value && props.product) {
    emit('add-to-cart', {
      product: props.product,
      quantity: quantity.value
    })
    // 加入购物车后提示（可替换为组件库的消息提示）
    alert(`已将${quantity.value}件【${props.product.productName}】加入购物车`)
  }
}

/**
 * 获取状态文本（兼容不同的状态值）
 * @param {string} status - 原始状态值
 * @returns {string} 格式化后的状态文本
 */
const getStatusText = (status) => {
  const statusMap = {
    '上架': '已上架',
    '在架': '已上架',
    '下架': '已下架',
    '缺货': '已缺货',
    '': '未知状态'
  }
  return statusMap[status] || '未知状态'
}

/**
 * 获取加入购物车按钮文本
 * @returns {string} 按钮文本
 */
const getAddCartText = () => {
  if (!props.product) return '加入购物车'
  if (!isAvailable.value) {
    return props.product.shelfStatus === '下架' ? '商品已下架' : '库存不足'
  }
  return '加入购物车'
}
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
  backdrop-filter: blur(2px); /* 毛玻璃效果 */
}

/* 弹窗内容 */
.modal-content {
  background-color: white;
  border-radius: 16px;
  width: 90%;
  max-width: 450px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

/* 弹窗头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  color: #333;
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
  padding: 0;
}

/* 商品图片区域 */
.product-image {
  width: 100%;
  aspect-ratio: 1/1;
  background-color: #f5f5f5;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-image img:hover {
  transform: scale(1.02); /* 轻微放大效果 */
}

/* 商品信息区域 */
.product-info {
  padding: 20px;
}

.product-name {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0 0 16px 0;
  line-height: 1.4;
  word-break: break-all; /* 超长名称换行 */
}

/* 价格区域 */
.product-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #eee;
}

.price-label {
  font-size: 14px;
  color: #999;
}

.price-value {
  font-size: 28px;
  font-weight: 700;
  color: #e53935;
}

/* 信息网格 */
.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: #999;
}

.info-value {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

/* 类型徽章 */
.type-badge {
  display: inline-block;
  padding: 2px 8px;
  background-color: #e8f5e9;
  color: #4CAF50;
  border-radius: 4px;
  font-size: 13px;
  width: fit-content;
}

/* 库存样式 */
.low-stock {
  color: #ff9800;
}

.stock-tip {
  font-size: 12px;
  color: #ff9800;
  font-weight: normal;
  margin-left: 4px;
}

/* 状态样式 */
.status-on {
  color: #4CAF50;
}

.status-off {
  color: #f44336;
}

.status-out {
  color: #9e9e9e;
}

/* 操作区域 */
.modal-actions {
  padding: 16px 20px 20px;
  display: flex;
  gap: 12px;
  align-items: center;
  border-top: 1px solid #eee;
}

/* 数量选择器 */
.quantity-selector {
  display: flex;
  align-items: center;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
}

.qty-btn {
  width: 36px;
  height: 36px;
  border: none;
  background-color: #f5f5f5;
  font-size: 18px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.qty-btn:hover:not(:disabled) {
  background-color: #e0e0e0;
}

.qty-btn:disabled {
  color: #bdbdbd;
  cursor: not-allowed;
}

.quantity-selector input {
  width: 50px;
  height: 36px;
  border: none;
  text-align: center;
  font-size: 14px;
  -moz-appearance: textfield; /* 隐藏Firefox数字输入框箭头 */
}

/* 隐藏Chrome数字输入框箭头 */
.quantity-selector input::-webkit-outer-spin-button,
.quantity-selector input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* 加入购物车按钮 */
.btn-add-cart {
  flex: 1;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #43a047;
}

.btn-primary:disabled {
  background-color: #bdbdbd;
  cursor: not-allowed;
}
</style>