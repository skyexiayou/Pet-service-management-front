<template>
  <!-- 全局加载弹窗：请求/加载数据时的遮罩提示 -->
  <div v-if="show" class="loading-overlay">
    <div class="loading-spinner">
      <div class="spinner"></div>
      <p v-if="message" class="loading-message">{{ message }}</p>
    </div>
  </div>
</template>

<script setup>
// 定义组件属性
defineProps({
  // 是否显示加载弹窗
  show: {
    type: Boolean,
    default: false
  },
  // 加载提示文案
  message: {
    type: String,
    default: '加载中...' // 替换乱码默认值，贴合中文加载场景
  }
})
</script>

<style scoped>
/* 加载遮罩层：全屏半透明背景，居中对齐 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9998; /* 低于弹窗但高于页面内容 */
}

/* 加载容器：白色背景，圆角，垂直排列 */
.loading-spinner {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

/* 旋转加载动画 */
.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3; /* 浅灰色边框 */
  border-top: 4px solid #4CAF50; /* 主题绿色顶部边框，贴合宠物系统主色 */
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

/* 旋转动画关键帧 */
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 加载提示文本 */
.loading-message {
  margin: 0;
  color: #333;
  font-size: 14px;
}
</style>