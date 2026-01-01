<template>
  <div class="filter-panel">
    <h3 class="filter-title">筛选条件</h3>
    <div class="filter-form">
      <div class="filter-row">
        <div class="filter-item">
          <label for="petName">宠物名称</label>
          <input
              id="petName"
              v-model="localFilters.petName"
              type="text"
              placeholder="请输入宠物名称"
          />
        </div>

        <div class="filter-item">
          <label for="petId">宠物ID</label>
          <input
              id="petId"
              v-model="localFilters.petId"
              type="number"
              placeholder="请输入宠物ID"
          />
        </div>

        <div class="filter-item">
          <label for="breed">品种</label>
          <input
              id="breed"
              v-model="localFilters.breed"
              type="text"
              placeholder="请输入宠物品种"
          />
        </div>

        <div class="filter-item">
          <label for="gender">性别</label>
          <select id="gender" v-model="localFilters.gender">
            <option value="">全部</option>
            <option value="M">公</option>
            <option value="F">母</option>
          </select>
        </div>
      </div>

      <div class="filter-row">
        <div class="filter-item">
          <label for="birthDateStart">出生日期起始</label>
          <input
              id="birthDateStart"
              v-model="localFilters.birthDateStart"
              type="month"
              placeholder="选择起始月份"
          />
        </div>

        <div class="filter-item">
          <label for="birthDateEnd">出生日期结束</label>
          <input
              id="birthDateEnd"
              v-model="localFilters.birthDateEnd"
              type="month"
              placeholder="选择结束月份"
          />
        </div>
      </div>

      <div class="filter-actions">
        <button class="btn btn-primary" @click="handleSearch">
          <span class="btn-icon">🔍</span>
          <span>筛选</span>
        </button>
        <button class="btn btn-secondary" @click="handleReset">
          <span class="btn-icon">🔄</span>
          <span>重置</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

// 定义props，规范类型和默认值
const props = defineProps({
  filters: {
    type: Object,
    required: false,
    default: () => ({
      petName: '',
      petId: null, // 修正：number类型初始值用null，避免空字符串转数字报错
      breed: '',
      gender: '',
      birthDateStart: '',
      birthDateEnd: ''
    })
  }
})

// 定义事件
const emit = defineEmits(['search', 'reset'])

// 本地筛选条件（深拷贝避免引用关联）
const localFilters = ref(JSON.parse(JSON.stringify(props.filters)))

// 监听父组件filters变化，同步到本地
watch(
    () => props.filters,
    (newFilters) => {
      localFilters.value = JSON.parse(JSON.stringify(newFilters))
    },
    { deep: true, immediate: true } // 立即执行+深度监听
)

// 筛选按钮逻辑
const handleSearch = () => {
  // 过滤空值（可选，根据后端需求）
  const submitFilters = {}
  Object.entries(localFilters.value).forEach(([key, val]) => {
    if (val !== '' && val !== null) {
      submitFilters[key] = val
    }
  })
  emit('search', submitFilters)
}

// 重置按钮逻辑
const handleReset = () => {
  localFilters.value = {
    petName: '',
    petId: null,
    breed: '',
    gender: '',
    birthDateStart: '',
    birthDateEnd: ''
  }
  emit('reset')
}
</script>

<style scoped>
.filter-panel {
  background-color: #fff;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #e0e0e0;
}

.filter-title {
  margin: 0 0 1.5rem 0;
  font-size: 1.1rem;
  color: #1976d2;
  font-weight: 600;
}

.filter-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.filter-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.filter-item label {
  font-weight: 500;
  color: #424242;
  font-size: 0.9rem;
}

.filter-item input,
.filter-item select {
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 0.9rem;
  transition: border-color 0.2s ease;
  box-sizing: border-box; /* 新增：避免padding导致宽度溢出 */
}

.filter-item input:focus,
.filter-item select:focus {
  outline: none;
  border-color: #1976d2;
  box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.2); /* 新增：聚焦高亮 */
}

/* 禁用input默认的数字增减按钮（优化体验） */
.filter-item input[type="number"]::-webkit-outer-spin-button,
.filter-item input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.filter-item input[type="number"] {
  -moz-appearance: textfield;
}

.filter-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding-top: 0.5rem;
}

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
  box-sizing: border-box;
}

.btn-icon {
  font-size: 1rem;
}

.btn-primary {
  background-color: #1976d2;
  color: #fff;
}

.btn-primary:hover {
  background-color: #1565c0;
  transform: translateY(-1px); /* 新增：hover微浮 */
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #424242;
}

.btn-secondary:hover {
  background-color: #e0e0e0;
  transform: translateY(-1px);
}

/* 移动端适配优化 */
@media (max-width: 768px) {
  .filter-row {
    grid-template-columns: 1fr;
  }

  .filter-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }

  .filter-panel {
    padding: 1rem;
    margin-bottom: 1rem;
  }
}
</style>