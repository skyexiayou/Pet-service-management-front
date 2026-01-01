<template>
  <!-- 空状态展示组件：无数据时的友好提示 -->
  <div class="empty-state">
    <div class="empty-icon">{{ icon }}</div>
    <p class="empty-message">{{ message }}</p>
    <!-- 操作按钮插槽（如“去添加”“去预约”等） -->
    <slot name="action"></slot>
  </div>
</template>

<script setup>
// 定义组件属性
defineProps({
  // 空状态提示文案
  message: {
    type: String,
    default: '暂无相关数据' // 替换乱码默认值，贴合中文场景
  },
  // 空状态图标（支持自定义emoji/图标字符）
  icon: {
    type: String,
    default: '📭' // 替换乱码默认值，用信封空箱图标贴合空状态语义
  }
})
</script>

<style scoped>
/* 空状态容器：居中、柔和阴影 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 空状态图标：大号展示，视觉突出 */
.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

/* 空状态提示文本：中等字号，浅灰色调 */
.empty-message {
  font-size: 18px;
  color: #666;
  margin-bottom: 20px;
}
</style>