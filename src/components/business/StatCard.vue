<template>
  <div class="stat-card">
    <div class="stat-icon" :style="{ backgroundColor: iconBgColor }">
      <span>{{ icon }}</span>
    </div>

    <div class="stat-content">
      <h4 class="stat-title">{{ title }}</h4>
      <div class="stat-value">{{ formattedValue }}</div>

      <div v-if="trend" class="stat-trend" :class="trendClass">
        <span class="trend-icon">{{ trendIcon }}</span>
        <span class="trend-text">{{ trend.percentage }}%</span>
        <span class="trend-label">{{ trend.label || 'vs 上期' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // 统计卡片标题
  title: {
    type: String,
    required: true
  },
  // 统计数值
  value: {
    type: [Number, String],
    required: true
  },
  // 卡片图标（支持emoji/自定义字符）
  icon: {
    type: String,
    default: '📊' // 替换乱码默认值为统计图表图标
  },
  // 图标背景色
  iconBgColor: {
    type: String,
    default: 'var(--color-primary-light)'
  },
  // 趋势数据 { direction: 'up' | 'down', percentage: 数值, label: 标签 }
  trend: {
    type: Object,
    default: null
  },
  // 数值格式化类型：number(数字) | currency(金额) | percentage(百分比)
  format: {
    type: String,
    default: 'number'
  }
})

// 格式化后的数值
const formattedValue = computed(() => {
  const val = props.value
  switch (props.format) {
    case 'currency':
      return `¥${Number(val).toLocaleString()}` // 替换乱码货币符号为人民币¥
    case 'percentage':
      return `${val}%`
    default:
      return typeof val === 'number' ? val.toLocaleString() : val
  }
})

// 趋势样式类（上升/下降）
const trendClass = computed(() => {
  if (!props.trend) return ''
  return props.trend.direction === 'up' ? 'trend-up' : 'trend-down'
})

// 趋势图标（上升↑/下降↓）
const trendIcon = computed(() => {
  if (!props.trend) return ''
  return props.trend.direction === 'up' ? '↑' : '↓' // 替换乱码为标准上下箭头
})
</script>

<style scoped>
.stat-card {
  background-color: var(--color-bg-primary);
  border-radius: var(--radius-xl);
  padding: var(--spacing-lg);
  box-shadow: var(--shadow-sm);
  display: flex;
  gap: var(--spacing-lg);
  transition: all var(--transition-base);
  border: 1px solid var(--color-border-light);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.stat-icon {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-3xl);
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.stat-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  line-height: var(--line-height-tight);
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.trend-up {
  color: var(--color-success);
}

.trend-down {
  color: var(--color-danger);
}

.trend-icon {
  font-size: var(--font-size-base);
}

.trend-label {
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-normal);
}

/* 响应式 */
@media (max-width: 640px) {
  .stat-card {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .stat-icon {
    width: 56px;
    height: 56px;
    font-size: var(--font-size-2xl);
  }

  .stat-value {
    font-size: var(--font-size-2xl);
  }
}
</style>