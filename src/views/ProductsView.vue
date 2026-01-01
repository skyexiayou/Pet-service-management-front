<template>
  <div class="products-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <h2 class="page-title">{{ userRole === 'admin' ? '宠物用品管理' : '宠物用品商城' }}</h2>
      
      <!-- 用户购物车入口 -->
      <div v-if="userRole !== 'admin'" class="header-actions">
        <button class="btn-cart" @click="goToCart">
          <span class="cart-icon">🛒</span>
          <span>购物车</span>
          <span v-if="cartCount > 0" class="cart-badge">{{ cartCount }}</span>
        </button>
      </div>
      
      <!-- 管理员添加按钮 -->
      <div v-else class="header-actions">
        <button class="btn-add" @click="openAddModal">
          <span>➕</span>
          <span>添加商品</span>
        </button>
      </div>
    </div>
    
    <!-- 搜索和筛选栏 -->
    <div class="filter-bar">
      <div class="search-box">
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索商品名称..."
          @keyup.enter="handleSearch"
        />
        <button class="btn-search" @click="handleSearch">搜索</button>
      </div>
      
      <div class="filter-options">
        <select v-model="filterType" @change="handleFilterChange">
          <option value="">全部类型</option>
          <option value="食品">食品</option>
          <option value="玩具">玩具</option>
          <option value="洗护">洗护</option>
          <option value="用品">用品</option>
          <option value="药品">药品</option>
          <option value="其他">其他</option>
        </select>
      </div>
    </div>
    
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>
    
    <!-- 空状态 -->
    <div v-else-if="filteredProducts.length === 0" class="empty-state">
      <div class="empty-icon">🛍️</div>
      <h3>暂无商品</h3>
      <p v-if="searchKeyword || filterType">没有找到符合条件的商品，试试其他搜索条件</p>
      <p v-else>商品正在上架中，敬请期待</p>
    </div>
    
    <!-- 商品网格 -->
    <div v-else class="products-grid">
      <ProductCard
        v-for="product in filteredProducts"
        :key="product.relId || product.productId"
        :product="product"
        :isAdmin="userRole === 'admin'"
        @add-to-cart="handleAddToCart"
        @view-detail="openDetailModal"
        @edit="openEditModal"
        @delete="handleDeleteProduct"
      />
    </div>
    
    <!-- 商品详情弹窗 -->
    <ProductDetailModal
      :visible="showDetailModal"
      :product="selectedProduct"
      :isAdmin="userRole === 'admin'"
      @close="showDetailModal = false"
      @add-to-cart="handleAddToCartWithQty"
    />
    
    <!-- 商品表单弹窗 -->
    <ProductFormModal
      :visible="showFormModal"
      :product="editingProduct"
      :mode="formMode"
      @close="closeFormModal"
      @save="handleSaveProduct"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { productAPI } from '../api/api.js'
import { addToCart as addToCartUtil, getCartItems, getCartCount } from '../utils/cartUtils.js'
import { saveProductImage, getProductImage, addImagesToProductList } from '../utils/productImageStorage.js'
import ProductCard from '../components/business/ProductCard.vue'
import ProductDetailModal from '../components/business/ProductDetailModal.vue'
import ProductFormModal from '../components/business/ProductFormModal.vue'

const router = useRouter()
const route = useRoute()

// ==================== 状态 ====================
const products = ref([])
const userRole = ref('user')
const isLoading = ref(false)
const searchKeyword = ref('')
const filterType = ref('')
const isSearching = ref(false) // 标记是否正在进行服务器端搜索

// 弹窗状态
const showDetailModal = ref(false)
const showFormModal = ref(false)
const selectedProduct = ref(null)
const editingProduct = ref(null)
const formMode = ref('add')

// 购物车数量
const cartCount = ref(0)

// ==================== 计算属性 ====================
const filteredProducts = computed(() => {
  let result = products.value
  
  // 按类型筛选
  if (filterType.value) {
    result = result.filter(p => p.productType === filterType.value)
  }
  
  // 按关键词搜索（本地过滤）
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(p => 
      p.productName?.toLowerCase().includes(keyword) ||
      p.productType?.toLowerCase().includes(keyword) ||
      p.supplier?.toLowerCase().includes(keyword)
    )
  }
  
  return result
})

// ==================== 用户信息 ====================
const checkUserRole = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (storedUserInfo) {
    try {
      const user = JSON.parse(storedUserInfo)
      if (user.isAdmin !== undefined) {
        userRole.value = user.isAdmin === true || user.isAdmin === 1 ? 'admin' : 'user'
      } else {
        userRole.value = user.role || 'user'
      }
    } catch (e) {
      userRole.value = 'user'
    }
  }
}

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

// ==================== 数据加载 ====================
const loadProducts = async () => {
  isLoading.value = true
  try {
    const response = await productAPI.getProductsWithStore()
    
    if (response.code === 200 && response.data) {
      // 添加本地图片
      products.value = addImagesToProductList(response.data)
    } else {
      console.error('加载商品失败:', response.message)
      products.value = []
    }
  } catch (error) {
    console.error('加载商品失败:', error)
    products.value = []
  } finally {
    isLoading.value = false
  }
}

const updateCartCount = () => {
  const userId = getUserId()
  if (userId) {
    cartCount.value = getCartCount(userId)
  }
}

// ==================== 搜索和筛选 ====================
const handleSearch = async () => {
  // 搜索时只加载基础数据，然后通过前端计算属性进行模糊匹配
  isLoading.value = true
  try {
    // 如果有类型筛选，先按类型加载数据
    let response
    if (filterType.value) {
      response = await productAPI.getProductsWithStoreByType(filterType.value)
    } else {
      // 否则加载所有商品
      response = await productAPI.getProductsWithStore()
    }
    
    if (response.code === 200 && response.data) {
      products.value = addImagesToProductList(response.data)
    }
  } catch (error) {
    console.error('搜索失败:', error)
  } finally {
    isLoading.value = false
  }
}

const handleFilterChange = async () => {
  isLoading.value = true
  try {
    let response
    if (filterType.value) {
      response = await productAPI.getProductsWithStoreByType(filterType.value)
    } else {
      response = await productAPI.getProductsWithStore()
    }
    
    if (response.code === 200 && response.data) {
      products.value = addImagesToProductList(response.data)
    }
  } catch (error) {
    console.error('筛选失败:', error)
  } finally {
    isLoading.value = false
  }
}

// ==================== 购物车操作 ====================
const handleAddToCart = (product) => {
  const userId = getUserId()
  if (!userId) {
    alert('请先登录')
    router.push('/login')
    return
  }
  
  const success = addToCartUtil(userId, {
    itemType: 'product',
    refId: product.relId,
    itemName: product.productName,
    unitPrice: product.price,
    quantity: 1,
    storeId: product.storeId
  })
  
  if (success) {
    updateCartCount()
    alert('已添加到购物车！')
  } else {
    alert('添加失败，请重试')
  }
}

const handleAddToCartWithQty = ({ product, quantity }) => {
  const userId = getUserId()
  if (!userId) {
    alert('请先登录')
    router.push('/login')
    return
  }
  
  const success = addToCartUtil(userId, {
    itemType: 'product',
    refId: product.relId,
    itemName: product.productName,
    unitPrice: product.price,
    quantity: quantity,
    storeId: product.storeId
  })
  
  if (success) {
    updateCartCount()
    showDetailModal.value = false
    alert(`已添加 ${quantity} 件商品到购物车！`)
  } else {
    alert('添加失败，请重试')
  }
}

const goToCart = () => {
  router.push('/cart')
}

// ==================== 弹窗操作 ====================
const openDetailModal = (product) => {
  selectedProduct.value = product
  showDetailModal.value = true
}

const openAddModal = () => {
  formMode.value = 'add'
  editingProduct.value = null
  showFormModal.value = true
}

const openEditModal = (product) => {
  formMode.value = 'edit'
  editingProduct.value = product
  showFormModal.value = true
}

const closeFormModal = () => {
  showFormModal.value = false
  editingProduct.value = null
}

// ==================== 管理员操作 ====================
const handleSaveProduct = async (productData) => {
  try {
    isLoading.value = true
    const imageData = productData.localImage
    delete productData.localImage
    
    let response
    let productId
    
    if (formMode.value === 'edit' && editingProduct.value) {
      // 更新商品
      response = await productAPI.updateProductWithStore(editingProduct.value.productId, productData)
      productId = editingProduct.value.productId
    } else {
      // 创建商品
      response = await productAPI.createProductWithStore(productData)
      if (response.code === 200 && response.data) {
        productId = response.data
      }
    }
    
    if (response.code === 200) {
      // 保存图片到本地
      if (imageData && productId) {
        saveProductImage(productId, imageData)
      }
      
      alert(formMode.value === 'edit' ? '商品更新成功！' : '商品添加成功！')
      closeFormModal()
      await loadProducts()
    } else {
      alert('操作失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('保存商品失败:', error)
    alert('保存失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

const handleDeleteProduct = async (product) => {
  if (!confirm(`确定要删除商品"${product.productName}"吗？`)) {
    return
  }
  
  try {
    isLoading.value = true
    const response = await productAPI.deleteProduct(product.productId)
    
    if (response.code === 200) {
      alert('商品删除成功！')
      await loadProducts()
    } else {
      alert('删除失败：' + (response.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除商品失败:', error)
    alert('删除失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// ==================== 生命周期 ====================
onMounted(async () => {
  checkUserRole()
  await loadProducts()
  updateCartCount()
})

// 监听搜索关键词变化，实时更新搜索结果
watch(searchKeyword, async (newKeyword, oldKeyword) => {
  // 只有当关键词变化且不为空时，才重新加载数据
  if (newKeyword !== oldKeyword) {
    await handleSearch()
  }
})

// 监听路由变化
watch(() => route.path, async () => {
  if (route.path === '/products') {
    await loadProducts()
    updateCartCount()
  }
})
</script>

<style scoped>
.products-container {
  padding: 24px;
  background-color: #f5f5f5;
  min-height: 100vh;
}

/* 页面头部 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #1976d2;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn-cart {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.btn-cart:hover {
  background-color: #43a047;
}

.cart-icon {
  font-size: 18px;
}

.cart-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  background-color: #e53935;
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.btn-add {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #1976d2;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add:hover {
  background-color: #1565c0;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.search-box {
  display: flex;
  flex: 1;
  min-width: 280px;
}

.search-box input {
  flex: 1;
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px 0 0 8px;
  font-size: 14px;
  outline: none;
}

.search-box input:focus {
  border-color: #4CAF50;
}

.btn-search {
  padding: 10px 20px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 0 8px 8px 0;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-search:hover {
  background-color: #43a047;
}

.filter-options select {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  background-color: white;
  cursor: pointer;
  min-width: 120px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: white;
  border-radius: 12px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e0e0e0;
  border-top-color: #4CAF50;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-state p {
  margin-top: 16px;
  color: #666;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background-color: white;
  border-radius: 12px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-state h3 {
  margin: 0 0 8px 0;
  color: #333;
}

.empty-state p {
  margin: 0;
  color: #999;
}

/* 商品网格 - 一行4个 */
.products-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

/* 响应式布局 */
@media (max-width: 1200px) {
  .products-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 900px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .products-container {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .header-actions {
    width: 100%;
  }
  
  .btn-cart,
  .btn-add {
    width: 100%;
    justify-content: center;
  }
  
  .filter-bar {
    flex-direction: column;
  }
  
  .search-box {
    min-width: 100%;
  }
  
  .filter-options select {
    width: 100%;
  }
  
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>
