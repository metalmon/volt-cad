/**
 * Раздача собранного «Чертежа» как мини-аппа Вольта.
 *
 *   bun run build && bun serve.ts
 *
 * Отдельный процесс, а не nginx соседнего репозитория: мини-апп — свой
 * продукт, и его раздача не должна лежать в конфигурации чужого.
 *
 * ⚠ `frame-ancestors` — единственная настоящая граница. Кто вправе встроить
 * приложение, решается ЗДЕСЬ: чужая страница с ним ничего не сделает, даже
 * зная адрес. Поэтому адрес хозяина задаётся переменной, а не зашит.
 */
const PORT = Number(process.env.PORT ?? 3600)
const HOST_ORIGIN = process.env.VOLT_ORIGIN ?? 'http://localhost:3000'
const ROOT = new URL('./build/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')

const headers = {
  'content-security-policy': `frame-ancestors ${HOST_ORIGIN}`,
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
}

const index = Bun.file(`${ROOT}index.html`)
if (!(await index.exists())) {
  console.error(`сборки нет: ${ROOT}index.html. Сперва «bun run build».`)
  process.exit(1)
}

Bun.serve({
  port: PORT,
  async fetch(request) {
    const url = new URL(request.url)
    // Путь из запроса не склеивается с корнем напрямую: «..» увело бы раздачу
    // за пределы сборки. Нормализуем и отбрасываем всё, что вышло наружу.
    const asked = decodeURIComponent(url.pathname).replace(/\\/g, '/')
    const safe = asked.split('/').filter((part) => part && part !== '.' && part !== '..')
    const file = Bun.file(safe.length ? `${ROOT}${safe.join('/')}` : `${ROOT}index.html`)
    // Одностраничное приложение: неизвестный путь — это маршрут, а не отказ.
    const body = (await file.exists()) ? file : Bun.file(`${ROOT}index.html`)
    return new Response(body, { headers })
  },
})

console.log(`«Чертёж» на http://localhost:${PORT}, встраивать разрешено ${HOST_ORIGIN}`)
