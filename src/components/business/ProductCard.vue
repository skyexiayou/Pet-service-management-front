<template>
  <div class="product-card" @click="handleClick">
    <!-- 商品图片 -->
    <div class="product-image">
      <img
          :src="displayImage"
          :alt="productName"
          @error="handleImageError"
          loading="lazy"
      />
      <!-- 状态标签 -->
      <div v-if="statusText" class="status-badge" :class="statusClass">
        {{ statusText }}
      </div>
    </div>

    <!-- 商品信息 -->
    <div class="product-info">
      <h3 class="product-name" :title="productName">{{ productName }}</h3>
      <p class="product-type">{{ productType }}</p>

      <div class="product-meta">
        <span class="product-stock" :class="{ 'low-stock': isLowStock }">
          库存: {{ productStoreStock }}
        </span>
      </div>

      <div class="product-footer">
        <div class="price-section">
          <span class="price">¥{{ formatPrice(productPrice) }}</span>
        </div>

        <!-- 普通用户操作按钮 -->
        <template v-if="!isAdmin">
          <button
              class="btn-cart"
              @click.stop="handleAddToCart"
              :disabled="!isAvailable"
              :title="isAvailable ? '加入购物车' : statusText"
          >
            <span class="cart-icon">🛒</span>
          </button>
        </template>

        <!-- 管理员操作按钮 -->
        <template v-else>
          <div class="admin-actions">
            <button class="btn-edit" @click.stop="handleEdit" title="编辑">✏️</button>
            <button class="btn-delete" @click.stop="handleDelete" title="删除">🗑️</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  product: {
    type: Object,
    required: true
  },
  isAdmin: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['add-to-cart', 'view-detail', 'edit', 'delete'])

// 默认占位图片（Base64格式，无需额外资源）
const defaultImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNGNUY1RjUiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI0JEQkRCRCIgZm9udC1zaXplPSI0MCI+商品图片</text></svg>'

// ========== 数据格式化与容错 ==========
/** 商品名称（兜底处理） */
const productName = computed(() => props.product.productName || '未命名商品')
/** 商品类型（兜底处理） */
const productType = computed(() => props.product.productType || '未知类型')
/** 商品库存（兜底处理） */
const productStoreStock = computed(() => {
  const stock = props.product.storeStock
  return stock === null || stock === undefined ? 0 : Number(stock)
})
/** 商品价格（兜底处理） */
const productPrice = computed(() => props.product.price || 0)
/** 商品上架状态（兜底处理） */
const productShelfStatus = computed(() => props.product.shelfStatus || '下架')

// ========== 计算属性 ==========
/** 显示的图片（优先本地图片 → 远程图片 → 默认图片） */
const displayImage = computed(() => {
  return props.product.localImage || props.product.imageUrl || defaultImage
})

/** 是否可购买（上架状态 + 库存>0） */
const isAvailable = computed(() => {
  const isOnShelf = ['上架', '在架'].includes(productShelfStatus.value)
  return isOnShelf && productStoreStock.value > 0
})

/** 是否低库存（库存≤10且>0） */
const isLowStock = computed(() => {
  return productStoreStock.value > 0 && productStoreStock.value <= 10
})

/** 状态标签样式类 */
const statusClass = computed(() => {
  if (productShelfStatus.value === '下架') return 'off-shelf'
  if (productStoreStock.value <= 0 || productShelfStatus.value === '缺货') return 'sold-out'
  return ''
})

/** 状态标签文本 */
const statusText = computed(() => {
  if (productShelfStatus.value === '下架') return '已下架'
  if (productStoreStock.value <= 0 || productShelfStatus.value === '缺货') return '已售罄'
  return ''
})

// ========== 方法 ==========
/** 格式化价格（保留2位小数） */
const formatPrice = (price) => {
  if (isNaN(Number(price))) return '0.00'
  return Number(price).toFixed(2)
}

/** 图片加载失败处理 */
const handleImageError = (e) => {
  e.target.src = defaultImage
}

/** 点击卡片查看详情 */
const handleClick = () => {
  emit('view-detail', props.product)
}

/** 加入购物车 */
const handleAddToCart = () => {
  if (isAvailable.value) {
    emit('add-to-cart', props.product)
  }
}

/** 编辑商品（管理员） */
const handleEdit = () => {
  emit('edit', props.product)
}

/** 删除商品（管理员） */
const handleDelete = () => {
  emit('delete', props.product)
}
</script>

<style scoped>
.product-card {
  background-color: #fafafa;
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
  cursor: pointer;
  border: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  height: 100%; /* 适配网格布局高度一致 */
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  border-color: #e0e0e0;
}

/* 商品图片区域 */
.product-image {
  position: relative;
  width: 100%;
  padding-top: 100%; /* 1:1 正方形比例 */
  background-color: #fff;
  overflow: hidden;
}

.product-image img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .product-image img {
  transform: scale(1.05); /* 鼠标悬浮轻微放大 */
}

/* 状态标签 */
.status-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  z-index: 10;
}

.status-badge.sold-out {
  background-color: #9e9e9e; /* 售罄-灰色 */
}

.status-badge.off-shelf {
  background-color: #f44336; /* 下架-红色 */
}

/* 商品信息区域 */
.product-info {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.product-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin: 0 0 6px 0;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-type {
  font-size: 12px;
  color: #4CAF50;
  margin: 0 0 8px 0;
  padding: 2px 8px;
  background-color: #e8f5e9;
  border-radius: 4px;
  display: inline-block;
  width: fit-content;
}

.product-meta {
  margin-bottom: 12px;
}

.product-stock {
  font-size: 13px;
  color: #757575;
}

.product-stock.low-stock {
  color: #ff9800; /* 低库存-橙色 */
}

/* 底部操作区 */
.product-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto; /* 自动顶到底部 */
}

.price-section {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.price {
  font-size: 20px;
  font-weight: 700;
  color: #e53935; /* 价格-红色 */
}

/* 购物车按钮 */
.btn-cart {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background-color: #4CAF50;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.btn-cart:hover:not(:disabled) {
  background-color: #43a047;
  transform: scale(1.1); /* 悬浮放大 */
}

.btn-cart:disabled {
  background-color: #bdbdbd;
  cursor: not-allowed;
}

.cart-icon {
  font-size: 18px;
}

/* 管理员操作按钮组 */
.admin-actions {
  display: flex;
  gap: 8px;
}

.btn-edit,
.btn-delete {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  font-size: 16px;
}

.btn-edit {
  background-color: #2196F3; /* 编辑-蓝色 */
  color: white;
}

.btn-edit:hover {
  background-color: #1976D2;
}

.btn-delete {
  background-color: #f44336; /* 删除-红色 */
  color: white;
}

.btn-delete:hover {
  background-color: #d32f2f;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .product-info {
    padding: 12px;
  }

  .product-name {
    font-size: 14px;
  }

  .price {
    font-size: 18px;
  }

  .btn-cart {
    width: 36px;
    height: 36px;
  }

  .btn-edit,
  .btn-delete {
    width: 32px;
    height: 32px;
    font-size: 14px;
  }
}
</style>