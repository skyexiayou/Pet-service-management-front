<template>
  <div class="leave-applications-view">
    <h2>员工请假管理</h2>
    
    <!-- 管理员操作区域 -->
    <div class="admin-actions">
      <button class="add-application-btn" @click="openAddForm">新增请假记录</button>
    </div>
    
    <!-- 新增/编辑请假申请表单 -->
    <div class="add-application-form" v-if="showAddForm">
      <h3>{{ isEditing ? '编辑请假记录' : '新增请假记录' }}</h3>
      <form @submit.prevent="submitForm">
        <div class="form-row">
          <div class="form-group">
            <label for="empId">选择员工 *</label>
            <select id="empId" v-model="formData.empId" required @change="onEmployeeChange">
              <option value="">请选择员工</option>
              <option v-for="emp in employees" :key="emp.empId" :value="emp.empId">
                {{ emp.empName }} - {{ emp.position }} ({{ emp.storeName }})
              </option>
            </select>
          </div>
          <div class="form-group">
            <label for="leaveType">请假类型 *</label>
            <select id="leaveType" v-model="formData.leaveType" required>
              <option value="病假">病假</option>
              <option value="事假">事假</option>
              <option value="年假">年假</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="startTime">开始时间 *</label>
            <input type="datetime-local" id="startTime" v-model="formData.startTime" required>
          </div>
          <div class="form-group">
            <label for="endTime">结束时间 *</label>
            <input type="datetime-local" id="endTime" v-model="formData.endTime" required>
          </div>
        </div>
        <div class="form-group">
          <label for="leaveReason">请假原因</label>
          <textarea id="leaveReason" v-model="formData.leaveReason" rows="3" placeholder="请输入请假原因"></textarea>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            {{ isSubmitting ? '提交中...' : (isEditing ? '保存修改' : '添加') }}
          </button>
          <button type="button" class="btn btn-secondary" @click="closeForm">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 筛选区域 -->
    <div class="filter-section">
      <select class="filter-select" v-model="filters.approveStatus" @change="loadLeaveRecords">
        <option value="">所有状态</option>
        <option value="待审批">待审批</option>
        <option value="已通过">已通过</option>
        <option value="已驳回">已驳回</option>
      </select>
      <select class="filter-select" v-model="filters.leaveType" @change="loadLeaveRecords">
        <option value="">所有类型</option>
        <option value="病假">病假</option>
        <option value="事假">事假</option>
        <option value="年假">年假</option>
      </select>
      <input type="text" class="filter-input" v-model="filters.empName" placeholder="搜索员工姓名" @input="debounceSearch">
      <button class="refresh-btn" @click="loadLeaveRecords" :disabled="isLoading">
        {{ isLoading ? '加载中...' : '刷新列表' }}
      </button>
    </div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 请假申请列表 -->
    <div v-else>
      <table class="leave-table" v-if="leaveRecords.length > 0">
        <thead>
          <tr>
            <th>员工姓名</th>
            <th>岗位</th>
            <th>门店</th>
            <th>请假类型</th>
            <th>开始时间</th>
            <th>结束时间</th>
            <th>请假原因</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in leaveRecords" :key="record.leaveId">
            <td>{{ record.empName }}</td>
            <td>{{ record.position }}</td>
            <td>{{ record.storeName }}</td>
            <td>{{ record.leaveType }}</td>
            <td>{{ formatDateTime(record.startTime) }}</td>
            <td>{{ formatDateTime(record.endTime) }}</td>
            <td>{{ record.leaveReason || '-' }}</td>
            <td>
              <span :class="['status-badge', getStatusClass(record.approveStatus)]">
                {{ record.approveStatus }}
              </span>
            </td>
            <td>
              <div class="action-buttons">
                <button v-if="record.approveStatus === '待审批'" 
                        class="approve-btn" 
                        @click="approveRecord(record.leaveId)"
                        :disabled="isLoading">
                  同意
                </button>
                <button v-if="record.approveStatus === '待审批'" 
                        class="reject-btn" 
                        @click="rejectRecord(record.leaveId)"
                        :disabled="isLoading">
                  拒绝
                </button>
                <button class="edit-btn" @click="editRecord(record)" :disabled="isLoading">
                  编辑
                </button>
                <button class="delete-btn" @click="deleteRecord(record.leaveId)" :disabled="isLoading">
                  删除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      
      <!-- 分页 -->
      <div class="pagination" v-if="totalRecords > pageSize">
        <button @click="changePage(currentPage - 1)" :disabled="currentPage <= 1">上一页</button>
        <span>第 {{ currentPage }} 页 / 共 {{ totalPages }} 页 ({{ totalRecords }} 条记录)</span>
        <button @click="changePage(currentPage + 1)" :disabled="currentPage >= totalPages">下一页</button>
      </div>
      
      <div v-if="leaveRecords.length === 0" class="no-data">
        <p>暂无请假记录</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { leaveAPI, employeeAPI, storeAPI } from '../api/api.js'

const router = useRouter()

// 数据
const leaveRecords = ref([])
const employees = ref([])
const isLoading = ref(false)
const isSubmitting = ref(false)
const showAddForm = ref(false)
const isEditing = ref(false)
const editingId = ref(null)

// 分页
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const totalPages = computed(() => Math.ceil(totalRecords.value / pageSize.value))

// 筛选
const filters = ref({
  approveStatus: '',
  leaveType: '',
  empName: ''
})

// 表单数据
const formData = ref({
  empId: '',
  storeId: '',
  leaveType: '病假',
  startTime: '',
  endTime: '',
  leaveReason: ''
})

// 防抖搜索
let searchTimeout = null
const debounceSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    loadLeaveRecords()
  }, 500)
}

// 检查权限
const checkPermission = () => {
  const userInfo = localStorage.getItem('userInfo')
  if (!userInfo) {
    alert('请先登录')
    router.push('/login')
    return false
  }
  try {
    const user = JSON.parse(userInfo)
    if (user.role !== 'admin') {
      alert('您没有权限访问此页面')
      router.push('/')
      return false
    }
    return true
  } catch (e) {
    alert('用户信息错误')
    router.push('/login')
    return false
  }
}

// 加载员工列表（从门店获取）
const loadEmployees = async () => {
  try {
    // 先获取所有门店
    const storeResponse = await storeAPI.getStores(1, 100)
    if (storeResponse.code === 200 && storeResponse.data) {
      const stores = storeResponse.data.list || storeResponse.data || []
      const allEmployees = []
      
      // 从每个门店获取员工
      for (const store of stores) {
        try {
          const empResponse = await employeeAPI.getEmployees(store.storeId, 1, 100)
          if (empResponse.code === 200 && empResponse.data) {
            const emps = empResponse.data.list || empResponse.data || []
            emps.forEach(emp => {
              emp.storeName = store.storeName
              allEmployees.push(emp)
            })
          }
        } catch (e) {
          console.error(`加载门店${store.storeId}员工失败:`, e)
        }
      }
      
      employees.value = allEmployees
    }
  } catch (error) {
    console.error('加载员工列表失败:', error)
    // 不显示错误提示，员工列表加载失败不影响主要功能
  }
}

// 加载请假记录
const loadLeaveRecords = async () => {
  try {
    isLoading.value = true
    const response = await leaveAPI.getAllLeaveRecords(
      currentPage.value,
      pageSize.value,
      filters.value.approveStatus,
      filters.value.leaveType,
      filters.value.empName
    )
    
    console.log('请假记录API响应:', response)
    
    // 处理响应
    if (response && response.code === 200) {
      if (response.data) {
        leaveRecords.value = response.data.list || []
        totalRecords.value = response.data.total || 0
      } else {
        leaveRecords.value = []
        totalRecords.value = 0
      }
    } else if (response && response.code) {
      // 后端返回了错误
      console.warn('请假记录API返回错误:', response)
      leaveRecords.value = []
      totalRecords.value = 0
      // 不显示alert，只在控制台记录
    } else {
      // 未知响应格式
      leaveRecords.value = []
      totalRecords.value = 0
    }
  } catch (error) {
    console.error('加载请假记录失败:', error)
    leaveRecords.value = []
    totalRecords.value = 0
  } finally {
    isLoading.value = false
  }
}

// 打开新增表单
const openAddForm = () => {
  isEditing.value = false
  editingId.value = null
  formData.value = {
    empId: '',
    storeId: '',
    leaveType: '病假',
    startTime: '',
    endTime: '',
    leaveReason: ''
  }
  showAddForm.value = true
}

// 关闭表单
const closeForm = () => {
  showAddForm.value = false
  isEditing.value = false
  editingId.value = null
}

// 员工选择变化时更新门店ID
const onEmployeeChange = () => {
  const emp = employees.value.find(e => e.empId === formData.value.empId)
  if (emp) {
    formData.value.storeId = emp.storeId
  }
}

// 提交表单
const submitForm = async () => {
  // 验证
  if (!formData.value.empId) {
    alert('请选择员工')
    return
  }
  if (!formData.value.startTime || !formData.value.endTime) {
    alert('请选择开始和结束时间')
    return
  }
  if (new Date(formData.value.startTime) >= new Date(formData.value.endTime)) {
    alert('结束时间必须晚于开始时间')
    return
  }

  try {
    isSubmitting.value = true
    
    const submitData = {
      empId: formData.value.empId,
      storeId: formData.value.storeId,
      leaveType: formData.value.leaveType,
      startTime: new Date(formData.value.startTime).toISOString(),
      endTime: new Date(formData.value.endTime).toISOString(),
      leaveReason: formData.value.leaveReason
    }

    let response
    if (isEditing.value) {
      response = await leaveAPI.updateLeaveRecord(editingId.value, submitData)
    } else {
      response = await leaveAPI.createLeaveRecord(submitData)
    }

    if (response.code === 200) {
      alert(isEditing.value ? '修改成功' : '添加成功')
      closeForm()
      loadLeaveRecords()
    } else {
      alert('操作失败：' + response.message)
    }
  } catch (error) {
    console.error('提交失败:', error)
    alert('操作失败：' + error.message)
  } finally {
    isSubmitting.value = false
  }
}

// 编辑记录
const editRecord = (record) => {
  isEditing.value = true
  editingId.value = record.leaveId
  formData.value = {
    empId: record.empId,
    storeId: record.storeId,
    leaveType: record.leaveType,
    startTime: formatDateTimeForInput(record.startTime),
    endTime: formatDateTimeForInput(record.endTime),
    leaveReason: record.leaveReason || ''
  }
  showAddForm.value = true
}

// 删除记录
const deleteRecord = async (leaveId) => {
  if (!confirm('确定要删除这条请假记录吗？')) return
  
  try {
    isLoading.value = true
    const response = await leaveAPI.deleteLeaveRecord(leaveId)
    if (response.code === 200) {
      alert('删除成功')
      loadLeaveRecords()
    } else {
      alert('删除失败：' + response.message)
    }
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// 同意请假
const approveRecord = async (leaveId) => {
  if (!confirm('确定要同意这个请假申请吗？')) return
  
  try {
    isLoading.value = true
    const response = await leaveAPI.approveLeaveRecord(leaveId, '已通过', null)
    if (response.code === 200) {
      alert('已同意请假申请')
      loadLeaveRecords()
    } else {
      alert('操作失败：' + response.message)
    }
  } catch (error) {
    console.error('审批失败:', error)
    alert('操作失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// 拒绝请假
const rejectRecord = async (leaveId) => {
  if (!confirm('确定要拒绝这个请假申请吗？')) return
  
  try {
    isLoading.value = true
    const response = await leaveAPI.approveLeaveRecord(leaveId, '已驳回', null)
    if (response.code === 200) {
      alert('已拒绝请假申请')
      loadLeaveRecords()
    } else {
      alert('操作失败：' + response.message)
    }
  } catch (error) {
    console.error('审批失败:', error)
    alert('操作失败：' + error.message)
  } finally {
    isLoading.value = false
  }
}

// 分页
const changePage = (page) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  loadLeaveRecords()
}

// 格式化日期时间
const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 格式化日期时间用于input
const formatDateTimeForInput = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toISOString().slice(0, 16)
}

// 获取状态样式类
const getStatusClass = (status) => {
  const classMap = {
    '待审批': 'pending',
    '已通过': 'approved',
    '已驳回': 'rejected'
  }
  return classMap[status] || ''
}

// 组件挂载
onMounted(() => {
  if (checkPermission()) {
    loadEmployees()
    loadLeaveRecords()
  }
})
</script>


<style scoped>
.leave-applications-view {
  max-width: 1200px;
  margin: 0 auto;
}

h2 {
  color: #4CAF50;
  margin-bottom: 20px;
}

/* 按钮样式 */
.btn {
  padding: 0.75rem 1.5rem;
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

/* 管理员操作区域 */
.admin-actions {
  margin-bottom: 20px;
  display: flex;
  justify-content: flex-end;
}

.add-application-btn {
  background-color: #4CAF50;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.add-application-btn:hover {
  background-color: #45a049;
}

/* 表单样式 */
.add-application-form {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 30px;
}

.add-application-form h3 {
  color: #4CAF50;
  margin-bottom: 20px;
}

.form-row {
  display: flex;
  gap: 20px;
  margin-bottom: 15px;
}

.form-group {
  flex: 1;
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 筛选区域 */
.filter-section {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-select,
.filter-input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
}

.filter-input {
  min-width: 150px;
}

.refresh-btn {
  background-color: #4CAF50;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
}

.refresh-btn:hover {
  background-color: #45a049;
}

/* 表格样式 */
.leave-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  overflow: hidden;
}

.leave-table th,
.leave-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.leave-table th {
  background-color: #f8f9fa;
  font-weight: bold;
  color: #333;
}

.leave-table tr:last-child td {
  border-bottom: none;
}

.leave-table tr:hover {
  background-color: #f5f5f5;
}

/* 状态标签 */
.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.status-badge.pending {
  background-color: #fff3cd;
  color: #856404;
}

.status-badge.approved {
  background-color: #d4edda;
  color: #155724;
}

.status-badge.rejected {
  background-color: #f8d7da;
  color: #721c24;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.approve-btn,
.reject-btn,
.edit-btn,
.delete-btn {
  padding: 5px 10px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: bold;
  transition: background-color 0.2s;
}

.approve-btn {
  background-color: #28a745;
  color: white;
}

.approve-btn:hover {
  background-color: #218838;
}

.reject-btn {
  background-color: #dc3545;
  color: white;
}

.reject-btn:hover {
  background-color: #c82333;
}

.edit-btn {
  background-color: #17a2b8;
  color: white;
}

.edit-btn:hover {
  background-color: #138496;
}

.delete-btn {
  background-color: #ffc107;
  color: #212529;
}

.delete-btn:hover {
  background-color: #e0a800;
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 20px;
  padding: 15px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.pagination button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: white;
  cursor: pointer;
  transition: all 0.2s;
}

.pagination button:hover:not(:disabled) {
  background-color: #4CAF50;
  color: white;
  border-color: #4CAF50;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 无数据状态 */
.no-data {
  text-align: center;
  padding: 40px;
  color: #666;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 加载状态 */
.loading {
  text-align: center;
  padding: 50px 0;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.loading p {
  font-size: 18px;
  color: #666;
}

/* 禁用按钮样式 */
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 响应式 */
@media (max-width: 768px) {
  .form-row {
    flex-direction: column;
    gap: 0;
  }
  
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .leave-table {
    font-size: 12px;
  }
  
  .leave-table th,
  .leave-table td {
    padding: 8px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
}
</style>
