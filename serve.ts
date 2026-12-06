/**
 * Раздача собранного «Чертежа» как мини-аппа Вольта.
 *
 *   bun run build && bun serve.ts
 *
 * Отдельный процесс, а не nginx соседнего репозитория: мини-апп — свой
 * продукт, и его раздача не должна лежать в конфигурации чужого.
 *
 * ⚠⚠ ТОЛЬКО ПО HTTPS, и это не предосторожность, а требование хозяина.
 * Замерено на живом стенде: по http Вольт отказывает кадру сам, своей же
 * политикой — «Framing 'http://localhost:3600/' violates frame-src 'self'
 * https: sandbox: http://sandbox.localhost». То есть http-мини-аппа не
 * существует в принципе, сколько ни правь заголовки у себя. Ровно поэтому и
 * панель документов живёт на https.
 *
 * ⚠ `frame-ancestors` — вторая граница, уже наша. Кто вправе встроить
 * приложение, решается ЗДЕСЬ: чужая страница с ним ничего не сделает, даже
 * зная адрес. Поэтому адрес хозяина задаётся переменной, а не зашит.
 */
const PORT = Number(process.env.PORT ?? 3600)
const CERT = process.env.TLS_CERT ?? new URL('./certs/fullchain.pem', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
const KEY = process.env.TLS_KEY ?? new URL('./certs/privkey.pem', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')

/*
 * Кто вправе встроить приложение — ЧЕТЫРЕ источника, а не один.
 *
 * Замерено на живом стенде: с одним `http://localhost:3000` настольный Вольт
 * получал «This content is blocked», а на экране — «никто не ответил на
 * рукопожатие». Причина не в рукопожатии: у настольного клиента источник
 * страницы свой (`tauri.localhost`), кадр до загрузки не доходит вовсе, и
 * отвечать там попросту некому. Список повторяет тот, что у панели
 * (`nginx.conf` соседнего репозитория), и порт 1420 в нём — это сборка
 * разработчика.
 */
const HOST_ORIGINS = (
  process.env.VOLT_ORIGINS ??
  "'self' http://localhost:3000 http://localhost:1420 http://tauri.localhost https://tauri.localhost"
).trim()
const ROOT = new URL('./build/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')

const headers = {
  'content-security-policy': `frame-ancestors ${HOST_ORIGINS}`,
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
}

const index = Bun.file(`${ROOT}index.html`)
if (!(await index.exists())) {
  console.error(`сборки нет: ${ROOT}index.html. Сперва «bun run build».`)
  process.exit(1)
}

const cert = Bun.file(CERT)
const key = Bun.file(KEY)
if (!(await cert.exists()) || !(await key.exists())) {
  // Без TLS поднимать нечего: Вольт такой кадр не откроет, и получасовое
  // «приложение не отвечает» было бы единственным следом.
  console.error(`нет сертификата: ${CERT} и ${KEY}. На стенде берутся из панели документов.`)
  process.exit(1)
}

Bun.serve({
  port: PORT,
  tls: { cert, key },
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

console.log(`«Чертёж» на https://localhost:${PORT}, встраивать разрешено: ${HOST_ORIGINS}`)
