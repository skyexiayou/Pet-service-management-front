<template>
  <div v-if="visible" class="modal-overlay" @click="handleClose">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h3>选择服务类型</h3>
        <button class="close-btn" @click="handleClose">×</button>
      </div>

      <div class="modal-body">
        <p class="modal-desc">请选择您需要预约的服务类型</p>

        <div class="service-options">
          <!-- 医疗服务 -->
          <div class="service-option" @click="selectService('medical')">
            <div class="service-icon">🏥</div>
            <div class="service-info">
              <h4>医疗服务</h4>
              <p>专业宠物医疗诊断与治疗</p>
            </div>
            <div class="service-arrow">→</div>
          </div>

          <!-- 寄养服务 -->
          <div class="service-option" @click="selectService('foster')">
            <div class="service-icon">🏠</div>
            <div class="service-info">
              <h4>寄养服务</h4>
              <p>安全贴心的宠物寄养照顾</p>
            </div>
            <div class="service-arrow">→</div>
          </div>

          <!-- 洗护服务 -->
          <div class="service-option" @click="selectService('grooming')">
            <div class="service-icon">🧴</div>
            <div class="service-info">
              <h4>洗护服务</h4>
              <p>专业宠物洗护美容护理</p>
            </div>
            <div class="service-arrow">→</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ref } from 'vue'

// 定义组件属性
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

// 定义组件事件
const emit = defineEmits(['close', 'select'])

// 路由实例
const router = useRouter()
// 服务加载状态（防止重复点击）
const isSelecting = ref(false)

/**
 * 关闭弹窗
 */
const handleClose = () => {
  emit('close')
}

/**
 * 选择服务类型并跳转
 * @param {string} serviceType - 服务类型（medical/foster/grooming）
 */
const selectService = (serviceType) => {
  // 防止重复点击
  if (isSelecting.value) return

  isSelecting.value = true

  try {
    // 触发选择事件
    emit('select', serviceType)
    // 关闭弹窗
    emit('close')

    // 服务类型与路由映射
    const routeMap = {
      medical: '/medical',
      foster: '/foster',
      grooming: '/grooming'
    }

    // 校验路由是否存在，避免跳转错误页面
    const targetRoute = routeMap[serviceType]
    if (targetRoute) {
      router.push(targetRoute).catch(err => {
        console.error('服务路由跳转失败:', err)
        // 跳转失败时的兜底处理（可选）
        alert('页面跳转失败，请稍后重试')
      })
    } else {
      console.warn(`未配置服务类型【${serviceType}】对应的路由`)
    }
  } finally {
    isSelecting.value = false
  }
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
  backdrop-filter: blur(2px); /* 毛玻璃效果提升体验 */
}

/* 弹窗内容容器 */
.modal-content {
  background-color: white;
  border-radius: 16px;
  width: 90%;
  max-width: 400px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15); /* 阴影增强立体感 */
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

/* 弹窗描述文本 */
.modal-desc {
  text-align: center;
  color: #666;
  margin: 0 0 20px 0;
  font-size: 14px;
  line-height: 1.5;
}

/* 服务选项列表 */
.service-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 单个服务选项 */
.service-option {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s ease; /* 延长过渡时间更丝滑 */
  position: relative;
  overflow: hidden;
}

/* 选项hover效果 */
.service-option:hover {
  border-color: #4CAF50;
  background-color: #f9fff9;
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(76, 175, 80, 0.1);
}

/* 服务图标 */
.service-icon {
  font-size: 32px;
  margin-right: 16px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 服务信息区域 */
.service-info {
  flex: 1;
}

.service-info h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
  color: #333;
  font-weight: 600;
}

.service-info p {
  margin: 0;
  font-size: 13px;
  color: #999;
  line-height: 1.4;
}

/* 箭头图标 */
.service-arrow {
  font-size: 20px;
  color: #4CAF50;
  opacity: 0;
  transition: opacity 0.25s ease;
  margin-right: 4px;
}

.service-option:hover .service-arrow {
  opacity: 1;
}

/* 响应式适配 */
@media (max-width: 375px) {
  .modal-body {
    padding: 16px;
  }

  .service-option {
    padding: 12px;
  }

  .service-icon {
    font-size: 28px;
    margin-right: 12px;
  }

  .service-info h4 {
    font-size: 15px;
  }
}
</style>