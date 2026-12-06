/*
 * Мост с Вольтом: чертёж становится мини-аппом.
 *
 * Снаружи это та же страница, что и раньше. Внутри Вольта она ещё и
 * объявляет инструменты: агент читает, что на листе, и чертит простую
 * геометрию, а человек видит каждое действие на холсте сразу.
 *
 * Уровни доступа — из набора панелей: `read` выполняется без спроса,
 * `confirm` спрашивает человека. Всё, что меняет чертёж, объявлено `confirm`:
 * чужой чертёж правится только с ведома того, кто за ним сидит.
 */
import { createPanel, panelTool } from '../vendor/panel-kit.js'
/*
 * ⚠ Точки ядру нужны НАСТОЯЩИЕ, а не простые объекты {x, y}.
 *
 * Замерено на живом приложении: `Circle` с простыми точками падает на
 * `this.points[0].project is not a function` — радиус он считает методом
 * точки. `Line` это переживает (его конструктор собирает точки сам), а
 * остальные — нет, и молчаливой поломкой это не ограничивается: объект просто
 * не появляется.
 *
 * Путь относительный по той же причине, что и у строк: `point.js` в карте
 * `exports` пакета нет.
 */
import { Point } from '../../node_modules/@design-core/core/core/entities/point.js'

/** Сколько объектов каждого вида лежит на листе. */
const countByType = (core) => {
  const all = core?.scene?.entities?.getAll?.() ?? []
  const counts = new Map()
  for (const item of all) {
    const type = item?.type ?? 'Неизвестно'
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  return counts
}

/** Габариты чертежа — словами, которые читаются в ответе. */
const extents = (core) => {
  try {
    const box = core.scene.boundingBox()
    if (!box || !Number.isFinite(box.xMin)) return null
    return {
      xMin: Number(box.xMin.toFixed(2)),
      yMin: Number(box.yMin.toFixed(2)),
      xMax: Number(box.xMax.toFixed(2)),
      yMax: Number(box.yMax.toFixed(2)),
    }
  } catch {
    return null
  }
}

const number = (value, what) => {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new Error(`${what}: нужно число, пришло «${value}»`)
  return parsed
}

/**
 * Поставить объект на чертёж и перерисовать холст.
 *
 * Возвращает число объектов ПОСЛЕ правки, прочитанное из сцены: ответ агенту
 * строится по документу, а не по тому, что мы собирались сделать.
 */
const place = (core, type, data) => {
  const before = core.scene.entities.count()
  core.scene.addEntity(type, data)
  core.canvas.requestPaint()
  const after = core.scene.entities.count()
  if (after <= before) throw new Error(`${type}: объект не появился на чертеже`)
  return after
}

export const connectToVolt = (core) =>
  createPanel({
    appName: 'Чертёж',
    getContext: () => {
      const counts = countByType(core)
      const total = [...counts.values()].reduce((sum, n) => sum + n, 0)
      const box = extents(core)
      return {
        title: 'Чертёж',
        summary: total
          ? `Объектов ${total}: ${[...counts].map(([type, n]) => `${type} — ${n}`).join(', ')}` +
            (box ? `. Габариты ${box.xMin}…${box.xMax} по X, ${box.yMin}…${box.yMax} по Y.` : '')
          : 'Лист пустой.',
        data: { total, byType: Object.fromEntries(counts), extents: box },
      }
    },
    tools: () => [
      panelTool({
        name: 'read_drawing',
        description:
          'What is on the sheet right now: how many objects of each kind, and the extents of the drawing in ' +
          'drawing units. Read this before drawing anything, so a new object lands next to the existing ones ' +
          'rather than on top of them.',
        level: 'read',
        run: () => {
          const counts = countByType(core)
          const box = extents(core)
          if (!counts.size) return 'Лист пустой: ни одного объекта.'
          const lines = [...counts].map(([type, n]) => `${type}: ${n}`)
          if (box) lines.push(`Габариты: X от ${box.xMin} до ${box.xMax}, Y от ${box.yMin} до ${box.yMax}`)
          return lines.join('\n')
        },
      }),

      panelTool({
        name: 'draw_line',
        description:
          'Draw one straight line between two points, in drawing units. The origin is bottom-left and Y grows ' +
          'upwards, as on any drawing — not as on a screen.',
        level: 'confirm',
        title: 'Начертить отрезок',
        inputSchema: {
          type: 'object',
          properties: {
            x1: { type: 'number' },
            y1: { type: 'number' },
            x2: { type: 'number' },
            y2: { type: 'number' },
          },
          required: ['x1', 'y1', 'x2', 'y2'],
        },
        run: (args) => {
          const from = new Point(number(args.x1, 'x1'), number(args.y1, 'y1'))
          const to = new Point(number(args.x2, 'x2'), number(args.y2, 'y2'))
          const total = place(core, 'Line', { points: [from, to] })
          return `Отрезок проведён из (${from.x}, ${from.y}) в (${to.x}, ${to.y}). Объектов на листе: ${total}.`
        },
      }),

      panelTool({
        name: 'draw_circle',
        description: 'Draw one circle from its centre and radius, in drawing units.',
        level: 'confirm',
        title: 'Начертить круг',
        inputSchema: {
          type: 'object',
          properties: { x: { type: 'number' }, y: { type: 'number' }, radius: { type: 'number' } },
          required: ['x', 'y', 'radius'],
        },
        run: (args) => {
          const radius = number(args.radius, 'radius')
          if (radius <= 0) throw new Error('радиус должен быть больше нуля')
          const centre = new Point(number(args.x, 'x'), number(args.y, 'y'))
          // Круг задаётся ДВУМЯ точками: центр и точка на окружности. Радиус
          // ядро считает как расстояние между ними, отдельного поля нет.
          const edge = new Point(centre.x + radius, centre.y)
          const total = place(core, 'Circle', { points: [centre, edge] })
          return `Круг с центром (${centre.x}, ${centre.y}) и радиусом ${radius} начерчен. Объектов на листе: ${total}.`
        },
      }),

      panelTool({
        name: 'draw_rectangle',
        description:
          'Draw one rectangle from two opposite corners, in drawing units. It is a closed polyline, the way a ' +
          'rectangle is drawn in CAD — not four separate lines.',
        level: 'confirm',
        title: 'Начертить прямоугольник',
        inputSchema: {
          type: 'object',
          properties: {
            x1: { type: 'number' },
            y1: { type: 'number' },
            x2: { type: 'number' },
            y2: { type: 'number' },
          },
          required: ['x1', 'y1', 'x2', 'y2'],
        },
        run: (args) => {
          const x1 = number(args.x1, 'x1')
          const y1 = number(args.y1, 'y1')
          const x2 = number(args.x2, 'x2')
          const y2 = number(args.y2, 'y2')
          if (x1 === x2 || y1 === y2) throw new Error('у прямоугольника нулевая сторона: углы совпадают по оси')
          const points = [
            new Point(x1, y1),
            new Point(x2, y1),
            new Point(x2, y2),
            new Point(x1, y2),
            new Point(x1, y1),
          ]
          const total = place(core, 'Polyline', { points })
          return `Прямоугольник от (${x1}, ${y1}) до (${x2}, ${y2}) начерчен. Объектов на листе: ${total}.`
        },
      }),

      panelTool({
        name: 'zoom_extents',
        description: 'Fit the whole drawing on screen, so the person sees what was just drawn.',
        level: 'read',
        run: () => {
          core.canvas.zoomExtents()
          core.canvas.requestPaint()
          return 'Чертёж показан целиком.'
        },
      }),
    ],
  })
