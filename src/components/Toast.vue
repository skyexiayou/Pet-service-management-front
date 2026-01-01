<template>
  <!-- 全局Toast提示组件：操作结果/系统提示 -->
  <transition name="toast-fade">
    <div v-if="visible" :class="['toast', `toast-${type}`]">
      <span class="toast-icon">{{ icon }}</span>
      <span class="toast-message">{{ message }}</span>
    </div>
  </transition>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

// 定义组件属性
const props = defineProps({
  // 提示文案（必填）
  message: {
    type: String,
    required: true
  },
  // 提示类型（success/error/warning/info）
  type: {
    type: String,
    default: 'info',
    validator: (value) => ['success', 'error', 'warning', 'info'].includes(value)
  },
  // 自动关闭时长（毫秒，0为不自动关闭）
  duration: {
    type: Number,
    default: 3000
  },
  // 是否显示提示
  show: {
    type: Boolean,
    default: false
  }
})

// 定义组件事件
const emit = defineEmits(['close'])

// 内部显示状态（解耦props，避免直接修改）
const visible = ref(props.show)

// 根据类型生成对应图标（替换乱码为语义化emoji）
const icon = computed(() => {
  const icons = {
    success: '✅', // 成功
    error: '❌',   // 错误
    warning: '⚠️', // 警告
    info: 'ℹ️'     // 信息
  }
  return icons[props.type] || icons.info
})

// 监听外部显示状态变化
watch(() => props.show, (newVal) => {
  visible.value = newVal
  // 自动关闭逻辑（时长>0时生效）
  if (newVal && props.duration > 0) {
    setTimeout(() => {
      visible.value = false
      emit('close') // 触发关闭事件
    }, props.duration)
  }
})
</script>

<style scoped>
/* Toast容器：固定右上角，弹性布局 */
.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 12px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 9999; /* 最高层级，确保不被遮挡 */
  min-width: 250px;
  max-width: 400px;
}

/* 提示图标 */
.toast-icon {
  font-size: 20px;
  font-weight: bold;
}

/* 提示文案 */
.toast-message {
  font-size: 14px;
  flex: 1;
}

/* 各类型样式：贴合Bootstrap语义化配色 */
.toast-success {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.toast-error {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.toast-warning {
  background-color: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.toast-info {
  background-color: #d1ecf1;
  color: #0c5460;
  border: 1px solid #bee5eb;
}

/* 过渡动画：右侧滑入/滑出 */
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: all 0.3s ease;
}

.toast-fade-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>