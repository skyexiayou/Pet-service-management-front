npm run<template>
  <div class="appointment-container">
    <h2>预约服务</h2>
    <div class="action-bar">
      <button class="btn" @click="showAddAppointmentForm = true">创建新预约</button>
    </div>
    
    <!-- 添加/编辑预约表单 -->
    <div v-if="showAddAppointmentForm" class="modal">
      <div class="modal-content">
        <h3>{{ editMode ? '编辑预约' : '创建新预约' }}</h3>
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label for="petId">选择宠物</label>
            <select id="petId" v-model="appointmentForm.petId" required>
              <option value="">请选择宠物</option>
              <option v-for="pet in pets" :key="pet.petId" :value="pet.petId">{{ pet.petName }}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="storeId">选择门店</label>
            <select id="storeId" v-model="appointmentForm.storeId" required>
              <option value="">请选择门店</option>
              <option v-for="store in stores" :key="store.storeId" :value="store.storeId">{{ store.storeName }}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="apptTime">预约时间</label>
            <input 
              type="datetime-local" 
              id="apptTime" 
              v-model="appointmentForm.apptTime" 
              required
            />
          </div>
          <div class="form-group">
            <label for="empId">选择员工</label>
            <select id="empId" v-model="appointmentForm.empId">
              <option value="">请选择员工</option>
              <option v-for="emp in employees" :key="emp.empId" :value="emp.empId">{{ emp.empName }} ({{ emp.position }})</option>
            </select>
          </div>
          <div class="form-group">
            <label for="beautyIds">选择美容项目</label>
            <div class="checkbox-group">
              <label v-for="beauty in beautyItems" :key="beauty.beautyId" class="checkbox-item">
                <input 
                  type="checkbox" 
                  :value="beauty.beautyId" 
                  v-model="appointmentForm.beautyIds"
                />
                {{ beauty.beautyName }} - ¥{{ beauty.price }}
              </label>
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn">{{ editMode ? '保存修改' : '创建预约' }}</button>
            <button type="button" class="btn btn-secondary" @click="showAddAppointmentForm = false">取消</button>
          </div>
        </form>
      </div>
    </div>
    
    <!-- 预约列表 -->
    <div class="appointment-list">
      <h3>我的预约</h3>
      <div v-if="appointments.length === 0" class="empty-state">
        <p>您还没有任何预约记录</p>
      </div>
      <div v-else class="appointments-table-container">
        <table class="appointments-table">
          <thead>
            <tr>
              <th>预约ID</th>
              <th>宠物</th>
              <th>门店</th>
              <th>预约时间</th>
              <th>状态</th>
              <th>员工</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="appointment in appointments" :key="appointment.apptId">
              <td>{{ appointment.apptId }}</td>
              <td>{{ getPetName(appointment.petId) }}</td>
              <td>{{ getStoreName(appointment.storeId) }}</td>
              <td>{{ formatDate(appointment.apptTime) }}</td>
              <td>{{ appointment.apptStatus }}</td>
              <td>{{ getEmpName(appointment.empId) }}</td>
              <td>
                <button class="btn btn-secondary" @click="viewAppointmentDetails(appointment)">详情</button>
                <button v-if="appointment.apptStatus === '待服务'" class="btn btn-danger" @click="cancelAppointment(appointment.apptId)">取消</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    
    <!-- 预约详情模态框 -->
    <div v-if="selectedAppointment" class="modal">
      <div class="modal-content">
        <h3>预约详情</h3>
        <div class="appointment-details">
          <p><strong>预约ID：</strong>{{ selectedAppointment.apptId }}</p>
          <p><strong>宠物：</strong>{{ getPetName(selectedAppointment.petId) }}</p>
          <p><strong>门店：</strong>{{ getStoreName(selectedAppointment.storeId) }}</p>
          <p><strong>预约时间：</strong>{{ formatDate(selectedAppointment.apptTime) }}</p>
          <p><strong>创建时间：</strong>{{ formatDate(selectedAppointment.createTime) }}</p>
          <p><strong>状态：</strong>{{ selectedAppointment.apptStatus }}</p>
          <p><strong>员工：</strong>{{ getEmpName(selectedAppointment.empId) }}</p>
          <p><strong>美容项目：</strong></p>
          <ul>
            <li v-for="beautyId in selectedAppointment.beautyIds" :key="beautyId">{{ getBeautyName(beautyId) }}</li>
          </ul>
        </div>
        <div class="form-actions">
          <button type="button" class="btn" @click="selectedAppointment = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { appointmentAPI, storeAPI, petAPI } from '../api/api.js'

// 路由和加载状态
const router = useRouter()
const route = useRoute()
const isLoading = ref(false)
const isSubmitting = ref(false)

// 数据列表
const pets = ref([])
const stores = ref([])
const employees = ref([])
const beautyItems = ref([])
const appointments = ref([])

// 获取当前用户ID
const getUserId = () => {
  const userData = JSON.parse(localStorage.getItem('user'))
  return userData?.userId || null
}

// 表单相关数据
const showAddAppointmentForm = ref(false)
const editMode = ref(false)
const selectedAppointment = ref(null)
const appointmentForm = ref({
  apptId: '',
  petId: '',
  storeId: '',
  empId: '',
  apptTime: '',
  beautyIds: []
})

// 辅助函数
const getPetName = (petId) => {
  const pet = pets.value.find(p => p.petId === petId)
  return pet ? pet.petName : '未知宠物'
}

const getStoreName = (storeId) => {
  const store = stores.value.find(s => s.storeId === storeId)
  return store ? store.storeName : '未知门店'
}

const getEmpName = (empId) => {
  if (!empId) return '未分配'
  const emp = employees.value.find(e => e.empId === empId)
  return emp ? emp.empName : '未知员工'
}

const getBeautyName = (beautyId) => {
  const beauty = beautyItems.value.find(b => b.beautyId === beautyId)
  return beauty ? beauty.beautyName : '未知项目'
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

// 重置表单
const resetForm = () => {
  appointmentForm.value = {
    apptId: '',
    petId: '',
    storeId: '',
    empId: '',
    apptTime: '',
    beautyIds: []
  }
  editMode.value = false
}

// 查看预约详情
const viewAppointmentDetails = (appointment) => {
  selectedAppointment.value = appointment
}

// 加载数据
const loadData = async () => {
  try {
    isLoading.value = true
    const userId = getUserId()
    if (!userId) return
    
    // 并行加载所有数据
    await Promise.all([
      loadPets(),
      loadStores(),
      loadAppointments()
    ])
  } catch (error) {
    console.error('加载数据失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 加载宠物数据
const loadPets = async () => {
  try {
    const userId = getUserId()
    if (!userId) return
    
    const response = await petAPI.getPets(userId)
    if (response.code === 200) {
      pets.value = response.data || []
    }
  } catch (error) {
    console.error('加载宠物数据失败:', error)
  }
}

// 加载门店数据
const loadStores = async () => {
  try {
    const response = await storeAPI.getStores()
    if (response.code === 200) {
      stores.value = response.data || []
    }
  } catch (error) {
    console.error('加载门店数据失败:', error)
  }
}

// 加载预约数据
const loadAppointments = async () => {
  try {
    const userId = getUserId()
    if (!userId) return
    
    const response = await appointmentAPI.getAppointments(userId)
    if (response.code === 200) {
      appointments.value = response.data || []
    }
  } catch (error) {
    console.error('加载预约数据失败:', error)
  }
}

// 取消预约
const cancelAppointment = async (apptId) => {
  if (confirm('确定要取消这个预约吗？')) {
    try {
      isLoading.value = true
      
      // 调用后端API取消预约
      await appointmentAPI.cancelAppointment(apptId)
      
      // 更新本地数据
      const appointment = appointments.value.find(a => a.apptId === apptId)
      if (appointment) {
        appointment.apptStatus = '已取消'
      }
    } catch (error) {
      console.error('取消预约失败:', error)
      // 回退方案：仅更新本地数据
      const appointment = appointments.value.find(a => a.apptId === apptId)
      if (appointment) {
        appointment.apptStatus = '已取消'
      }
      alert('取消预约失败，请重试')
    } finally {
      isLoading.value = false
    }
  }
}

// 提交表单
const handleSubmit = async () => {
  try {
    isSubmitting.value = true
    const userId = getUserId()
    if (!userId) {
      alert('请先登录')
      return
    }
    
    // 添加用户ID到表单数据
    const appointmentData = {
      ...appointmentForm.value,
      userId: userId
    }
    
    if (editMode.value) {
      // 编辑预约
      await appointmentAPI.updateAppointment(appointmentForm.value.apptId, appointmentData)
      
      // 更新本地数据
      const index = appointments.value.findIndex(a => a.apptId === appointmentForm.value.apptId)
      if (index !== -1) {
        appointments.value[index] = { ...appointmentForm.value }
      }
    } else {
      // 创建新预约
      const response = await appointmentAPI.createAppointment(appointmentData)
      if (response.code === 200 && response.data) {
        // 添加成功，更新本地数据
        appointments.value.push(response.data)
      }
    }
    
    showAddAppointmentForm.value = false
    resetForm()
  } catch (error) {
    console.error('提交表单失败:', error)
    alert('操作失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}

// 组件挂载时加载数据
onMounted(() => {
  loadData()
})

// 监听路由变化，每次进入页面都刷新数据
watch(() => route.path, () => {
  if (route.path === '/appointment') {
    loadData()
  }
})
</script>

<style scoped>
.appointment-container {
  padding: 2rem 0;
}

.action-bar {
  margin-bottom: 1.5rem;
  text-align: right;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  border-radius: 8px;
  padding: 2rem;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.appointment-list {
  margin-top: 2rem;
}

.empty-state {
  text-align: center;
  padding: 2rem;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.appointments-table-container {
  overflow-x: auto;
}

.appointments-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.appointments-table th,
.appointments-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.appointments-table th {
  background-color: #f5f5f5;
  font-weight: bold;
}

.appointments-table tr:last-child td {
  border-bottom: none;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.form-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

.appointment-details {
  margin-bottom: 1.5rem;
}

.appointment-details p {
  margin-bottom: 0.5rem;
}

.appointment-details ul {
  margin-left: 1.5rem;
}
</style>