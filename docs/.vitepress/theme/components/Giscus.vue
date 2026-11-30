<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const host = ref<HTMLElement | null>(null)
const unavailable = ref(false)

const attrs: Record<string, string> = {
  'data-repo': 'ZangXuanyi/fcpp-for-dbd-md',
  'data-repo-id': 'R_kgDOWA6pkg',
  'data-category': 'Announcements',
  'data-category-id': 'DIC_kwDOWA6pks4DMSIH',
  'data-mapping': 'pathname',
  'data-strict': '0',
  'data-reactions-enabled': '1',
  'data-emit-metadata': '0',
  'data-input-position': 'top',
  'data-theme': 'preferred_color_scheme',
  'data-lang': 'zh-CN',
  'data-loading': 'lazy',
}

function onMessage(event: MessageEvent) {
  if (event.origin !== 'https://giscus.app') return
  const error = event.data?.giscus?.error
  if (typeof error === 'string' && error.includes('not installed')) {
    unavailable.value = true
  }
}

function mount() {
  if (!host.value || host.value.querySelector('script')) return

  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  for (const [key, value] of Object.entries(attrs)) {
    script.setAttribute(key, value)
  }
  host.value.appendChild(script)
}

onMounted(() => {
  window.addEventListener('message', onMessage)
  mount()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
})
</script>

<template>
  <section id="comments" class="fai-comments">
    <p class="fai-comments__title" role="heading" aria-level="2">评论</p>
    <p class="fai-comments__hint">
      评论基于 GitHub Discussions，需要登录 GitHub 账号；也可以在
      <a href="https://github.com/ZangXuanyi/fcpp-for-dbd-md/discussions" target="_blank" rel="noreferrer">仓库讨论区</a>
      直接发起话题。
    </p>
    <div v-if="unavailable" class="fai-comments__fallback">
      <p>评论区正在配置中：本站仓库还没有安装 giscus App，暂时无法加载讨论区。</p>
      <p>
        如果这是你的仓库，请
        <a href="https://github.com/apps/giscus/installations/new" target="_blank" rel="noreferrer">安装 giscus</a>
        并授权 <code>ZangXuanyi/fcpp-for-dbd-md</code>，然后刷新本页。
      </p>
    </div>
    <div v-else ref="host" class="fai-comments__host" />
  </section>
</template>
