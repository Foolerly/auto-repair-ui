import { afterEach, expect, it, vi } from 'vitest'
import { createRenderer, nextTick, compile, ssrContextKey } from 'vue'
import { parse } from 'vue/compiler-sfc'
import source from '../src/views/h5/CreateOrder.vue?raw'
import CreateOrder from '../src/views/h5/CreateOrder.vue'

const { submit, query } = vi.hoisted(() => ({ submit: vi.fn(), query: {} as Record<string, string> }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ query }) }))
vi.mock('element-plus', () => ({ ElMessage: { warning: vi.fn(), success: vi.fn() } }))
vi.mock('../src/api', () => ({
  getCustomer: () => ({ customerId: 3 }),
  getVehicles: async () => ({ data: [{ id: 1, plateNumber: 'A' }, { id: 2, plateNumber: 'B' }] }),
  createWorkOrderApi: submit,
}))

// Mount Vue without a DOM. Exercise the actual selector binding and submit handler.
const renderer = createRenderer<any, any>({
  createElement: tag => ({ tag, props: {} }), patchProp(el, key, _, value) { el.props[key] = value },
  createText: () => ({}), createComment: () => ({}), setText() {}, setElementText() {},
  parentNode: () => null, nextSibling: () => null, insert() {}, remove() {},
})
afterEach(() => { submit.mockClear(); delete query.vehicleId })
it.each([undefined, '1'])('submits selected vehicle B with initial vehicle %s', async initial => {
  if (initial) query.vehicleId = initial
  const app = renderer.createApp({ setup: (props, ctx) => ({ ...CreateOrder.setup!(props,ctx) }), render: compile(parse(source).descriptor.template!.content) })
  app.provide(ssrContextKey, {})
  const controls: Record<string, any[]> = {}
  for (const name of ['el-header','el-button','el-icon','ArrowLeft','el-main','el-card','el-form','el-form-item','el-select','el-option','el-input']) {
    app.component(name, { inheritAttrs:false, setup(_, { attrs, slots }) {
      ;(controls[name] ??= []).push(attrs)
      return () => slots.default?.()
    } })
  }
  app.mount({})
  await nextTick()
  const select = controls['el-select'][0]
  select['onUpdate:modelValue'](2)
  select.onChange?.(2)
  controls['el-input'][0]['onUpdate:modelValue']('异响')
  await controls['el-button'].at(-1).onClick()
  expect(submit).toHaveBeenCalledWith(expect.objectContaining({ vehicleId: 2 }))
  app.unmount()
})
