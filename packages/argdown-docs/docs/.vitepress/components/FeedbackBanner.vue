<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

// Change the key when the banner text changes, so that the new banner is
// shown again to readers who dismissed the old one.
const STORAGE_KEY = "argdown-banner-dismissed:rfc-0001";
const DISCUSSION_URL = "https://github.com/argdown/argdown/discussions/684";

const el = ref<HTMLElement>();
const visible = ref(true);
let observer: ResizeObserver | undefined;

// The default theme reserves --vp-layout-top-height for the layout-top slot.
const setLayoutTopHeight = (height: number) => {
  document.documentElement.style.setProperty(
    "--vp-layout-top-height",
    `${height}px`
  );
};

onMounted(() => {
  if (localStorage.getItem(STORAGE_KEY)) {
    visible.value = false;
    return;
  }
  observer = new ResizeObserver(() => {
    if (el.value) setLayoutTopHeight(el.value.offsetHeight);
  });
  if (el.value) observer.observe(el.value);
});

onBeforeUnmount(() => observer?.disconnect());

const dismiss = () => {
  localStorage.setItem(STORAGE_KEY, "1");
  observer?.disconnect();
  visible.value = false;
  document.documentElement.classList.add("feedback-banner-dismissed");
  document.documentElement.style.removeProperty("--vp-layout-top-height");
};
</script>

<template>
  <div v-if="visible" ref="el" class="feedback-banner">
    <p class="text">
      <strong>Argdown 3.0:</strong> The proposed Argdown Language Definition
      (RFC&nbsp;0001) is open for feedback (until Dec 31, 2026).
      <a :href="DISCUSSION_URL" target="_blank" rel="noopener"
        >Join the discussion&nbsp;→</a
      >
    </p>
    <button
      type="button"
      class="close"
      aria-label="Dismiss this banner"
      @click="dismiss"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.feedback-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--vp-z-index-layout-top, 40);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 48px 8px 16px;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font-size: 14px;
  line-height: 20px;
  text-align: center;
}

.text {
  margin: 0;
}

.text a {
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  white-space: nowrap;
}

.close {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  width: 28px;
  height: 28px;
  border-radius: 4px;
  color: inherit;
  font-size: 20px;
  line-height: 28px;
}

.close:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>

<style>
/* Reserve room for the banner before it is mounted and measured, so the
   page does not jump. Readers who dismissed it get the class from a head
   script in config.mts, before the first paint. */
html:not(.feedback-banner-dismissed) {
  --vp-layout-top-height: 36px;
}

html.feedback-banner-dismissed .feedback-banner {
  display: none;
}
</style>
