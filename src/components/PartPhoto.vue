<template>
  <span class="part-photo" role="img" :aria-label="name + (custom ? '' : '示意图')">
    <img v-if="custom" :src="image || undefined" :alt="name" loading="lazy" @error="failed = true" />
    <span v-else class="sample" :style="style"></span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
const props = defineProps<{ name: string; image?: string | null }>()
const failed = ref(false)
watch(() => props.image, () => { failed.value = false })
const custom = computed(() => props.image && !failed.value && !/images\/parts\/.*\.svg$/i.test(props.image))
// 顺序与两张本地图集的格子一致。机滤优先于机油匹配。
const rules: [RegExp, number][] = [
  [/机油滤|机滤|机油格/, 1], [/机油|润滑油/, 0], [/空气滤|空滤/, 2],
  [/刹车片|制动片|刹车皮/, 3], [/轮胎/, 4], [/火花塞/, 5],
  [/电池|电瓶/, 6], [/雨刷|雨刮/, 7], [/灯泡/, 14], [/大灯|前照灯/, 8],
  [/制动盘|刹车盘/, 9], [/空调滤|空调格/, 10], [/防冻液|冷却液/, 11],
  [/减震|减振/, 12], [/皮带/, 13], [/刹车油|制动液/, 16], [/冷媒|制冷剂/, 17],
  [/玻璃水|清洗液/, 18], [/点火线圈/, 19],
]
const style = computed(() => {
  const index = rules.find(([rule]) => rule.test(props.name))?.[1] ?? 15
  const side = index < 16 ? 4 : 2
  const cell = index % 16
  const step = 100 / (side - 1)
  return {
    backgroundImage: 'url(' + import.meta.env.BASE_URL + 'images/parts/' + (side === 4 ? 'catalog' : 'service') + '.png)',
    backgroundSize: side * 100 + '%',
    backgroundPosition: (cell % side) * step + '% ' + Math.floor(cell / side) * step + '%',
  }
})
</script>

<style scoped>
.part-photo { display: block; width: 52px; aspect-ratio: 1; flex: none; background: white; border-radius: 8px; overflow: hidden; }
.sample, img { display: block; width: 100%; height: 100%; object-fit: contain; background-repeat: no-repeat; }
</style>
