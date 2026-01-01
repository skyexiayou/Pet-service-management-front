<template>
  <div class="pet-profile-container">
    <!-- 页面标题和操作栏 -->
    <div class="page-header">
      <h2 class="page-title">{{ userRole === 'admin' ? '宠物档案管理' : '我的宠物' }}</h2>
      <button v-if="userRole !== 'admin'" class="btn btn-add" @click="openAddModal">
        <span class="btn-icon">➕</span>
        <span>添加宠物</span>
      </button>
    </div>

    <!-- 筛选面板（仅管理员） -->
    <FilterPanel
      v-if="userRole === 'admin'"
      :filters="filters"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 管理员添加按钮 -->
    <div v-if="userRole === 'admin'" class="admin-actions">
      <button class="btn btn-add" @click="openAddModal">
        <span class="btn-icon">➕</span>
        <span>添加宠物</span>
      </button>
    </div>

    <!-- 加载状态 -->
    <Loading v-if="loading" />

    <!-- 空状态 -->
    <div v-else-if="pets.length === 0" class="empty-state">
      <span class="empty-icon">🐾</span>
      <p class="empty-text">暂无宠物档案</p>
      <button class="btn btn-add" @click="openAddModal">添加第一个宠物</button>
    </div>

    <!-- 宠物列表 -->
    <div v-else class="pets-grid">
      <PetCard
        v-for="pet in pets"
        :key="pet.petId"
        :pet="pet"
        @detail="showPetDetail"
        @delete="confirmDeletePet"
      />
    </div>

    <!-- 宠物详情弹窗 -->
    <PetDetailModal
      :pet="selectedPet"
      :visible="showDetailModal"
      @close="showDetailModal = false"
      @imageUpdated="handleImageUpdated"
    />

    <!-- 添加/编辑宠物弹窗 -->
    <PetFormModal
      :pet="editingPet"
      :visible="showFormModal"
      :mode="formMode"
      @close="closeFormModal"
      @save="savePet"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { petAPI } from '../api/api.js'
import PetCard from '../components/business/PetCard.vue'
import PetDetailModal from '../components/business/PetDetailModal.vue'
import PetFormModal from '../components/business/PetFormModal.vue'
import FilterPanel from '../components/business/FilterPanel.vue'
import Loading from '../components/Loading.vue'
import { useToast } from '../composables/useToast'
import { addImagesToList, savePetImage, deletePetImage, getPetImage } from '../utils/petImageStorage'

const { showToast } = useToast()

// 用户角色
const userRole = ref('user')

// 加载状态
const loading = ref(false)

// 宠物列表
const pets = ref([])

// 筛选条件
const filters = ref({
  petName: '',
  petId: '',
  breed: '',
  gender: '',
  birthDateStart: '',
  birthDateEnd: ''
})

// 宠物详情弹窗
const showDetailModal = ref(false)
const selectedPet = ref({})

// 添加/编辑宠物弹窗
const showFormModal = ref(false)
const formMode = ref('add') // 'add' or 'edit'
const editingPet = ref(null)

// 检查用户角色
const checkUserRole = () => {
  const storedUserInfo = localStorage.getItem('userInfo')
  if (storedUserInfo) {
    try {
      const user = JSON.parse(storedUserInfo)
      // 优先使用 isAdmin 字段，如果没有则使用 role 字段
      if (user.isAdmin !== undefined) {
        userRole.value = user.isAdmin === true || user.isAdmin === 1 ? 'admin' : 'user'
      } else {
        userRole.value = user.role || 'user'
      }
    } catch (e) {
      console.error('解析用户角色失败:', e)
      userRole.value = 'user'
    }
  }
}

// 加载宠物列表
const loadPets = async () => {
  loading.value = true
  try {
    let response
    
    if (userRole.value === 'admin') {
      // 管理员：获取所有宠物
      response = await petAPI.getAllPets()
    } else {
      // 普通用户：获取自己的宠物
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      const userId = parseInt(userInfo.userId)
      
      if (isNaN(userId)) {
        showToast('用户信息错误', 'error')
        return
      }
      
      response = await petAPI.getPetsByUserId(userId)
    }
    
    console.log('API响应:', response)
    
    // 处理不同的响应格式
    let petList = []
    if (response) {
      if (response.code === 200 && response.data) {
        // 标准格式: {code: 200, data: [...]}
        petList = response.data
      } else if (Array.isArray(response)) {
        // 直接返回数组
        petList = response
      } else if (Array.isArray(response.data)) {
        // 有data但没有code
        petList = response.data
      }
    }
    
    // 为宠物列表添加本地存储的图片
    pets.value = addImagesToList(petList)
    console.log('处理后的宠物列表:', pets.value)
    
  } catch (err) {
    console.error('获取宠物列表失败:', err)
    showToast(err.message || '获取宠物列表失败', 'error')
  } finally {
    loading.value = false
  }
}

// 处理搜索
const handleSearch = async (searchFilters) => {
  loading.value = true
  try {
    // 转换月份格式为日期格式（YYYY-MM-01）
    const apiFilters = { ...searchFilters }
    if (apiFilters.birthDateStart) {
      apiFilters.birthDateStart = `${apiFilters.birthDateStart}-01`
    }
    if (apiFilters.birthDateEnd) {
      // 获取该月的最后一天
      const [year, month] = apiFilters.birthDateEnd.split('-')
      const lastDay = new Date(year, month, 0).getDate()
      apiFilters.birthDateEnd = `${apiFilters.birthDateEnd}-${lastDay}`
    }

    const response = await petAPI.searchPets(apiFilters)
    
    // 处理不同的响应格式
    let petList = []
    if (response) {
      if (response.code === 200 && response.data) {
        petList = response.data
      } else if (Array.isArray(response)) {
        petList = response
      } else if (Array.isArray(response.data)) {
        petList = response.data
      }
    }
    
    pets.value = addImagesToList(petList)
    showToast(`找到 ${petList.length} 个宠物`, 'success')
  } catch (err) {
    console.error('搜索宠物失败:', err)
    showToast(err.message || '搜索失败', 'error')
  } finally {
    loading.value = false
  }
}

// 处理重置
const handleReset = () => {
  filters.value = {
    petName: '',
    petId: '',
    breed: '',
    gender: '',
    birthDateStart: '',
    birthDateEnd: ''
  }
  loadPets()
}

// 打开添加弹窗
const openAddModal = () => {
  formMode.value = 'add'
  editingPet.value = null
  showFormModal.value = true
}

// 关闭表单弹窗
const closeFormModal = () => {
  showFormModal.value = false
  editingPet.value = null
}

// 查看宠物详情
const showPetDetail = (pet) => {
  selectedPet.value = pet
  showDetailModal.value = true
}

// 处理图片更新（从详情弹窗上传）
const handleImageUpdated = ({ petId, image }) => {
  // 更新列表中对应宠物的图片
  const petIndex = pets.value.findIndex(p => p.petId === petId)
  if (petIndex !== -1) {
    pets.value[petIndex].localImage = image
  }
  // 同时更新selectedPet
  if (selectedPet.value && selectedPet.value.petId === petId) {
    selectedPet.value.localImage = image
  }
  showToast('图片更新成功', 'success')
}

// 确认删除宠物
const confirmDeletePet = (pet) => {
  if (confirm(`确定要删除宠物"${pet.petName}"吗？此操作不可恢复。`)) {
    deletePet(pet)
  }
}

// 删除宠物
const deletePet = async (pet) => {
  loading.value = true
  try {
    const response = await petAPI.deletePet(pet.petId)
    // 处理不同的响应格式
    const success = response === true || response?.code === 200 || response === 1
    if (success) {
      // 同时删除本地存储的图片
      deletePetImage(pet.petId)
      showToast('宠物删除成功', 'success')
      loadPets()
    } else {
      showToast(response?.message || '删除失败', 'error')
    }
  } catch (err) {
    console.error('删除宠物失败:', err)
    showToast(err.message || '删除失败', 'error')
  } finally {
    loading.value = false
  }
}

// 保存宠物
const savePet = async (petData) => {
  loading.value = true
  try {
    // 提取图片数据（不发送到后端）
    const imageData = petData.localImage
    delete petData.localImage
    
    // 如果是普通用户，自动添加当前用户ID
    if (userRole.value !== 'admin') {
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      petData.userId = userInfo.userId
    }
    
    // 管理员添加宠物时也需要userId
    if (!petData.userId) {
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      petData.userId = userInfo.userId
    }

    let response
    let petId
    if (formMode.value === 'edit' && editingPet.value) {
      // 更新宠物
      response = await petAPI.updatePet(editingPet.value.petId, petData)
      petId = editingPet.value.petId
    } else {
      // 添加宠物
      response = await petAPI.createPet(petData)
      // 获取新创建的宠物ID
      if (response?.code === 200 && response?.data) {
        petId = response.data
      } else if (typeof response === 'number') {
        petId = response
      }
    }

    // 处理不同的响应格式
    const success = response?.code === 200 || typeof response === 'number' || response === true
    
    if (success) {
      // 如果有图片，保存到本地存储
      if (imageData && petId) {
        savePetImage(petId, imageData)
      }
      
      showToast(formMode.value === 'edit' ? '宠物更新成功' : '宠物添加成功', 'success')
      closeFormModal()
      loadPets()
    } else {
      showToast(response?.message || '保存失败', 'error')
    }
  } catch (err) {
    console.error('保存宠物失败:', err)
    showToast(err.message || '保存失败', 'error')
  } finally {
    loading.value = false
  }
}

// 组件挂载时加载数据
onMounted(() => {
  checkUserRole()
  loadPets()
})
</script>

<style scoped>
.pet-profile-container {
  padding: 2rem;
  background-color: #f5f5f5;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 1.8rem;
  color: #1976d2;
  margin: 0;
  font-weight: 600;
}

/* 管理员操作栏 */
.admin-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 2rem;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  gap: 1rem;
}

.empty-icon {
  font-size: 4rem;
  opacity: 0.5;
}

.empty-text {
  font-size: 1.1rem;
  color: #757575;
  margin: 0;
}

/* 宠物卡片网格 */
.pets-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
}

/* 按钮样式 */
.btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-icon {
  font-size: 1rem;
}

.btn-add {
  background-color: #1976d2;
  color: white;
}

.btn-add:hover {
  background-color: #1565c0;
}

/* 响应式布局 */
@media (max-width: 1400px) {
  .pets-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 1024px) {
  .pets-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .pets-grid {
    grid-template-columns: 1fr;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }
}
</style>