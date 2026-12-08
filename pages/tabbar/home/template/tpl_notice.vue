<template>
  <view class="layout" :class="{ styled: styled }" v-if="texts.length" :style="wrapperStyle">
    <view class="notice-bar">
      <image
        v-if="hasCustomIcon"
        class="notice-icon"
        :src="item.img"
        mode="aspectFit"
      />
      <view v-if="hasCustomIcon" class="notice-divider"></view>
      <view
        v-if="isHorizontal"
        class="notice-body notice-body--row"
        :style="{ backgroundColor: styled ? 'transparent' : item.bk_color }"
      >
        <view v-if="!hasCustomIcon" class="notice-volume-icon">
          <u-icon name="volume" :color="noticeColor" size="18"></u-icon>
        </view>
        <view
          class="notice-marquee"
          :class="{ 'notice-marquee--fade': shouldMarquee }"
          :style="staticAlignStyle"
        >
          <view
            v-if="shouldMarquee"
            class="notice-marquee-track"
            :style="marqueeTrackStyle"
          >
            <view
              v-for="copyIndex in 2"
              :key="copyIndex"
              class="notice-marquee-group"
            >
              <text
                v-for="(notice, idx) in titleList"
                :key="`${copyIndex}-${idx}`"
                class="notice-marquee-item"
                :style="noticeTextStyle"
                @click="clickNotice(idx)"
              >
                {{ notice.context }}
              </text>
            </view>
          </view>
          <text
            v-else
            class="notice-static-text"
            :style="noticeTextStyle"
            @click="clickNotice(0)"
          >
            {{ titleList[0]?.context }}
          </text>
        </view>
      </view>
      <view v-else class="notice-body">
        <u-notice-bar
          direction="column"
          :icon="hasCustomIcon ? '' : 'volume'"
          :bg-color="styled ? 'transparent' : item.bk_color"
          :color="noticeColor"
          :text="texts"
          :justify-content="justifyContentValue"
          :custom-style="noticeBarCustomStyle"
          @click="clickNotice"
        ></u-notice-bar>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { modelNavigateTo } from "./tpl";

const props = defineProps<{ res: any }>();

const item = computed(() => props.res?.list?.[0] || {});

// 面板保存过样式字段才启用自定义样式，老数据保持原样
const styled = computed(() => props.res && props.res.paddingX !== undefined);

const hasCustomIcon = computed(() => Boolean(styled.value && item.value.img));

const isHorizontal = computed(
  () => styled.value && item.value.direction === "horizontal"
);

const noticeColor = computed(() => item.value.color || "#f9ae3d");

const wrapperStyle = computed(() => {
  const res = props.res || {};
  if (!styled.value) return {};
  const bg =
    !res.bgColor2 || res.bgColor1 === res.bgColor2
      ? res.bgColor1
      : `linear-gradient(180deg, ${res.bgColor1}, ${res.bgColor2})`;
  const radius = Number(res.borderRadius) || 0;
  return {
    padding: `${Number(res.paddingTop) || 0}rpx ${Number(res.paddingX) || 0}rpx ${Number(res.paddingBottom) || 0}rpx`,
    background: bg,
    borderRadius: `${radius}rpx`,
    marginBottom: `${Number(res.pageGap) || 0}rpx`,
    overflow: radius > 0 ? "hidden" : "visible",
  };
});

/** 将文本对齐方式转换为 u-column-notice 支持的 flex 对齐值 */
const justifyContentValue = computed(() => {
  const align = styled.value ? item.value.textAlign || "left" : "left";
  if (align === "center") return "center";
  if (align === "right") return "flex-end";
  return "flex-start";
});

const noticeBarCustomStyle = computed(() =>
  styled.value ? { padding: "12rpx 8rpx" } : {}
);

const titleList = computed(() => {
  const titles = item.value?.title;
  if (!Array.isArray(titles)) return [];
  return titles.filter(
    (t: any) => t && t.context != null && String(t.context).length > 0
  );
});

const texts = computed(() =>
  titleList.value.map((t: any) => String(t.context))
);

/** 单条极短公告静态对齐展示，多条或较长公告启用首帧左对齐的无缝横滚 */
const shouldMarquee = computed(() => {
  if (texts.value.length > 1) return true;
  return (texts.value[0] || "").length > 16;
});

/** 根据公告总字数动态计算滚动周期，保持平稳阅读速度 */
const marqueeTrackStyle = computed(() => {
  const totalChars = texts.value.reduce((sum, text) => sum + text.length, 0);
  const durationSeconds = Math.max(10, Math.round(totalChars * 0.28));
  return {
    animationDuration: `${durationSeconds}s`,
  };
});

const staticAlignStyle = computed(() =>
  shouldMarquee.value
    ? {}
    : {
        justifyContent: justifyContentValue.value,
      }
);

const noticeTextStyle = computed(() => ({
  color: noticeColor.value,
}));

/** 点击公告条目时跳转到对应配置链接 */
function clickNotice(index?: number) {
  const target =
    typeof index === "number"
      ? titleList.value[index] || titleList.value[0]
      : titleList.value[0];
  if (target && target.url) {
    modelNavigateTo(target);
  }
}
</script>
<style lang="scss" scoped>
@import "./tpl.scss";
.layout {
  display: flex;
  align-items: center;
  height: 84rpx;
  background: #ffffff;
}
.layout.styled {
  height: auto;
}
.notice-bar {
  width: 100%;
  min-height: 68rpx;
  display: flex;
  align-items: center;
}
.notice-icon {
  width: 126rpx;
  height: 36rpx;
  flex-shrink: 0;
  margin-right: 12rpx;
}
.notice-divider {
  width: 2rpx;
  height: 24rpx;
  flex-shrink: 0;
  margin-right: 14rpx;
  background: rgba(0, 0, 0, 0.08);
}
.notice-body {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.notice-body--row {
  display: flex;
  align-items: center;
  padding: 12rpx 4rpx;
}
.notice-volume-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin-right: 10rpx;
}
.notice-marquee {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
}
.notice-marquee--fade {
  -webkit-mask-image: linear-gradient(
    90deg,
    #000000 0%,
    #000000 calc(100% - 28rpx),
    transparent 100%
  );
  mask-image: linear-gradient(
    90deg,
    #000000 0%,
    #000000 calc(100% - 28rpx),
    transparent 100%
  );
}
.notice-marquee-track {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  will-change: transform;
  animation-name: notice-marquee-scroll;
  animation-timing-function: linear;
  animation-delay: 0.6s;
  animation-iteration-count: infinite;
}
.notice-marquee-group {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
.notice-marquee-item {
  font-size: 26rpx;
  line-height: 38rpx;
  white-space: nowrap;
  padding-right: 72rpx;
}
.notice-static-text {
  font-size: 26rpx;
  line-height: 38rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@keyframes notice-marquee-scroll {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(-50%, 0, 0);
  }
}
:deep(.u-notice__swiper) {
  height: 40rpx !important;
}
</style>
