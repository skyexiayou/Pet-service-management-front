<template>
  <div class="cart-container">
    <h2>我的购物车</h2>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading">
      <p>正在加载购物车...</p>
    </div>

    <!-- 购物车为空 -->
    <div v-else-if="cartItems.length === 0" class="empty-state">
      <div class="empty-icon">🛒</div>
      <h3>购物车是空的</h3>
      <p>快去挑选心仪的商品和服务吧！</p>
      <div class="empty-actions">
        <router-link to="/products" class="btn btn-primary">去购物</router-link>
        <button class="btn btn-secondary" @click="showServiceModal = true">预约服务</button>
      </div>
    </div>

    <!-- 购物车列表 -->
    <div v-else class="cart-content">
      <!-- 商品列表 -->
      <div class="cart-items">
        <div class="cart-header">
          <label class="select-all">
            <input type="checkbox" v-model="selectAll" @change="toggleSelectAll" />
            <span>全选</span>
          </label>
          <span class="header-name">商品信息</span>
          <span class="header-price">单价</span>
          <span class="header-quantity">数量</span>
          <span class="header-subtotal">小计</span>
          <span class="header-action">操作</span>
        </div>

        <div class="cart-item" v-for="item in cartItems" :key="item.itemId">
          <label class="item-select">
            <input type="checkbox" v-model="item.selected" @change="updateSelection" />
          </label>
          <div class="item-info">
            <span class="item-type" :class="item.itemType">
              {{ item.itemType === 'product' ? '商品' : '服务' }}
            </span>
            <span class="item-name">{{ item.itemName }}</span>
          </div>
          <div class="item-price">¥{{ formatPrice(item.unitPrice) }}</div>
          <div class="item-quantity">
            <button class="qty-btn" @click="decreaseQuantity(item)" :disabled="item.quantity <= 1">-</button>
            <input type="number" v-model.number="item.quantity" @change="updateQuantity(item)" min="1" />
            <button class="qty-btn" @click="increaseQuantity(item)">+</button>
          </div>
          <div class="item-subtotal">¥{{ formatPrice(item.unitPrice * item.quantity) }}</div>
          <div class="item-action">
            <button class="btn btn-sm btn-danger" @click="removeItem(item.itemId)">删除</button>
          </div>
        </div>
      </div>

      <!-- 结算栏 -->
      <div class="cart-footer">
        <div class="footer-left">
          <label class="select-all">
            <input type="checkbox" v-model="selectAll" @change="toggleSelectAll" />
            <span>全选</span>
          </label>
          <button class="btn btn-text" @click="removeSelected" :disabled="selectedCount === 0">
            删除选中
          </button>
          <button class="btn btn-text" @click="clearAllCart">清空购物车</button>
        </div>
        <div class="footer-right">
          <div class="selected-info">
            已选择 <span class="count">{{ selectedCount }}</span> 件商品
          </div>
          <div class="total-price">
            合计：<span class="price">¥{{ formatPrice(selectedTotal) }}</span>
          </div>
          <button 
            class="btn btn-primary btn-checkout" 
            @click="checkout"
            :disabled="selectedCount === 0 || isSubmitting"
          >
            {{ isSubmitting ? '结算中...' : '去结算' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 结算确认弹窗 -->
    <div v-if="showCheckoutModal" class="modal-overlay" @click="closeCheckoutModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>确认订单</h3>
          <button class="close-btn" @click="closeCheckoutModal">×</button>
        </div>
        <div class="modal-body">
          <div class="checkout-summary">
            <h4>订单商品</h4>
            <div class="checkout-items">
              <div class="checkout-item" v-for="item in selectedItems" :key="item.itemId">
                <span class="item-name">{{ item.itemName }}</span>
                <span class="item-qty">x{{ item.quantity }}</span>
                <span class="item-price">¥{{ formatPrice(item.unitPrice * item.quantity) }}</span>
              </div>
            </div>
            <div class="checkout-total">
              <span>订单总额：</span>
              <span class="total-amount">¥{{ formatPrice(selectedTotal) }}</span>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" @click="confirmCheckout" :disabled="isSubmitting">
              {{ isSubmitting ? '提交中...' : '确认提交' }}
            </button>
            <button class="btn btn-secondary" @click="closeCheckoutModal">取消</button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 服务选择弹窗 -->
    <ServiceSelectModal
      :visible="showServiceModal"
      @close="showServiceModal = false"
      @select="handleServiceSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getCartItems, updateCartItem, removeFromCart, clearCart, getCartItemsByType } from '../utils/cartUtils.js'
import { orderAPI } from '../api/api.js'
import ServiceSelectModal from '../components/business/ServiceSelectModal.vue'

const router = useRouter()

// ==================== 状态 ====================
const isLoading = ref(false)
const isSubmitting = ref(false)
const cartItems = ref([])
const selectAll = ref(false)
const showCheckoutModal = ref(false)
const showServiceModal = ref(false)

// ==================== 用户信息 ====================
const getUserId = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) return null
  try {
    const userData = JSON.parse(storedUserInfo)
    return userData?.userId || null
  } catch (e) {
    return null
  }
}

const isAdmin = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (!storedUserInfo) return false
  try {
    const userData = JSON.parse(storedUserInfo)
    return userData?.role === 'admin' || userData?.isAdmin === true || userData?.isAdmin === 1
  } catch (e) {
    return false
  }
}

// ==================== 计算属性 ====================
const selectedItems = computed(() => {
  return cartItems.value.filter(item => item.selected)
})

const selectedCount = computed(() => {
  return selectedItems.value.reduce((count, item) => count + item.quantity, 0)
})

const selectedTotal = computed(() => {
  return selectedItems.value.reduce((total, item) => {
    return total + (item.unitPrice * item.quantity)
  }, 0)
})

// ==================== 工具函数 ====================
const formatPrice = (price) => {
  if (price === null || price === undefined) return '0.00'
  return Number(price).toFixed(2)
}

// ==================== 数据加载 ====================
const loadCartItems = () => {
  const userId = getUserId()
  if (!userId) {
    alert('请先登录')
    router.push('/login')
    return
  }

  // 管理员不显示购物车
  if (isAdmin()) {
    router.push('/')
    return
  }

  isLoading.value = true
  try {
    const items = getCartItems(userId)
    // 添加selected属性
    cartItems.value = items.map(item => ({
      ...item,
      selected: false
    }))
  } catch (error) {
    console.error('加载购物车失败:', error)
    cartItems.value = []
  } finally {
    isLoading.value = false
  }
}

// ==================== 操作函数 ====================
const toggleSelectAll = () => {
  cartItems.value.forEach(item => {
    item.selected = selectAll.value
  })
}

const updateSelection = () => {
  selectAll.value = cartItems.value.length > 0 && cartItems.value.every(item => item.selected)
}

const increaseQuantity = (item) => {
  item.quantity++
  saveQuantityChange(item)
}

const decreaseQuantity = (item) => {
  if (item.quantity > 1) {
    item.quantity--
    saveQuantityChange(item)
  }
}

const updateQuantity = (item) => {
  if (item.quantity < 1) {
    item.quantity = 1
  }
  saveQuantityChange(item)
}

const saveQuantityChange = (item) => {
  const userId = getUserId()
  if (userId) {
    updateCartItem(userId, item.itemId, item.quantity)
  }
}

const removeItem = (itemId) => {
  if (!confirm('确定要删除该商品吗？')) return
  
  const userId = getUserId()
  if (userId) {
    removeFromCart(userId, itemId)
    loadCartItems()
  }
}

const removeSelected = () => {
  if (selectedItems.value.length === 0) return
  if (!confirm(`确定要删除选中的 ${selectedItems.value.length} 件商品吗？`)) return
  
  const userId = getUserId()
  if (userId) {
    selectedItems.value.forEach(item => {
      removeFromCart(userId, item.itemId)
    })
    loadCartItems()
  }
}

const clearAllCart = () => {
  if (!confirm('确定要清空购物车吗？')) return
  
  const userId = getUserId()
  if (userId) {
    clearCart(userId)
    loadCartItems()
  }
}

// ==================== 结算 ====================
const checkout = () => {
  if (selectedItems.value.length === 0) {
    alert('请选择要结算的商品')
    return
  }
  showCheckoutModal.value = true
}

const closeCheckoutModal = () => {
  showCheckoutModal.value = false
}

const confirmCheckout = async () => {
  try {
    isSubmitting.value = true
    const userId = getUserId()
    
    // 分离商品和服务
    const productItems = selectedItems.value.filter(item => item.itemType === 'product')
    const serviceItems = selectedItems.value.filter(item => item.itemType === 'service')
    
    // 按门店分组商品
    const storeGroups = {}
    productItems.forEach(item => {
      const storeId = item.storeId || 1 // 默认门店ID为1
      if (!storeGroups[storeId]) {
        storeGroups[storeId] = []
      }
      storeGroups[storeId].push(item)
    })
    
    // 为每个门店创建订单
    for (const [storeId, items] of Object.entries(storeGroups)) {
      const orderData = {
        userId: userId,
        storeId: parseInt(storeId),
        products: items.map(item => ({
          relId: item.refId,
          quantity: item.quantity,
          actualPrice: item.unitPrice
        }))
      }
      
      const response = await orderAPI.createOrderFromProducts(orderData)
      if (!response || (response.code !== 0 && response.code !== 200)) {
        throw new Error(response?.message || '创建订单失败')
      }
    }
    
    // 清除已结算的商品
    selectedItems.value.forEach(item => {
      removeFromCart(userId, item.itemId)
    })
    
    alert('订单创建成功！')
    closeCheckoutModal()
    loadCartItems()
    
    // 跳转到订单页面
    router.push('/orders')
  } catch (error) {
    console.error('结算失败:', error)
    alert('结算失败：' + error.message)
  } finally {
    isSubmitting.value = false
  }
}

// ==================== 服务选择 ====================
const handleServiceSelect = (serviceType) => {
  console.log('选择服务:', serviceType)
}

// ==================== 初始化 ====================
onMounted(() => {
  loadCartItems()
})
</script>

<style scoped>
.cart-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

h2 {
  color: #4CAF50;
  margin-bottom: 20px;
}

/* 加载状态 */
.loading {
  text-align: center;
  padding: 50px 0;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state h3 {
  color: #333;
  margin-bottom: 10px;
}

.empty-state p {
  color: #666;
  margin-bottom: 20px;
}

.empty-actions {
  display: flex;
  gap: 15px;
  justify-content: center;
}

/* 购物车内容 */
.cart-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

/* 购物车头部 */
.cart-header {
  display: grid;
  grid-template-columns: 50px 1fr 100px 150px 100px 80px;
  gap: 10px;
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #eee;
  font-weight: 600;
  color: #666;
  align-items: center;
}

/* 购物车项目 */
.cart-item {
  display: grid;
  grid-template-columns: 50px 1fr 100px 150px 100px 80px;
  gap: 10px;
  padding: 20px;
  border-bottom: 1px solid #eee;
  align-items: center;
}

.cart-item:last-child {
  border-bottom: none;
}

.item-select input {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.item-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.item-type {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  width: fit-content;
}

.item-type.product {
  background-color: #e3f2fd;
  color: #1976d2;
}

.item-type.service {
  background-color: #fff3e0;
  color: #f57c00;
}

.item-name {
  font-weight: 500;
  color: #333;
}

.item-price {
  color: #666;
}

.item-quantity {
  display: flex;
  align-items: center;
  gap: 5px;
}

.qty-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
  font-size: 16px;
}

.qty-btn:hover:not(:disabled) {
  background: #f5f5f5;
}

.qty-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.item-quantity input {
  width: 50px;
  height: 28px;
  text-align: center;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.item-subtotal {
  color: #e53935;
  font-weight: bold;
}

/* 结算栏 */
.cart-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: #f8f9fa;
  border-top: 2px solid #eee;
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.select-all {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.select-all input {
  width: 18px;
  height: 18px;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.selected-info .count {
  color: #e53935;
  font-weight: bold;
}

.total-price .price {
  color: #e53935;
  font-size: 24px;
  font-weight: bold;
}

.btn-checkout {
  padding: 12px 40px;
  font-size: 16px;
}

/* 按钮样式 */
.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover {
  background-color: #45a049;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background-color: #5a6268;
}

.btn-danger {
  background-color: #dc3545;
  color: white;
}

.btn-danger:hover {
  background-color: #c82333;
}

.btn-text {
  background: none;
  color: #666;
  padding: 8px;
}

.btn-text:hover {
  color: #333;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 12px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 弹窗 */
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
}

.modal-content {
  background-color: white;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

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
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #999;
}

.modal-body {
  padding: 20px;
}

/* 结算确认 */
.checkout-summary h4 {
  margin-bottom: 15px;
  color: #333;
}

.checkout-items {
  margin-bottom: 20px;
}

.checkout-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}

.checkout-item .item-name {
  flex: 1;
}

.checkout-item .item-qty {
  color: #666;
  margin: 0 20px;
}

.checkout-item .item-price {
  color: #e53935;
}

.checkout-total {
  display: flex;
  justify-content: space-between;
  padding: 15px 0;
  font-size: 18px;
  font-weight: bold;
}

.checkout-total .total-amount {
  color: #e53935;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

/* 响应式 */
@media (max-width: 768px) {
  .cart-header {
    display: none;
  }

  .cart-item {
    grid-template-columns: 30px 1fr;
    grid-template-rows: auto auto auto;
    gap: 10px;
  }

  .item-info {
    grid-column: 2;
  }

  .item-price,
  .item-quantity,
  .item-subtotal,
  .item-action {
    grid-column: 2;
  }

  .cart-footer {
    flex-direction: column;
    gap: 15px;
  }

  .footer-left,
  .footer-right {
    width: 100%;
    justify-content: space-between;
  }

  .empty-actions {
    flex-direction: column;
  }
}
</style>
