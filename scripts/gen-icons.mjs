// 生成 PWA 图标与 favicon（设计：墨色底 + 朱橙圆角方块 + 米白播放键）
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const iconDir = join(root, 'public', 'icons')
mkdirSync(iconDir, { recursive: true })

const INK = '#1c1917'
const ACCENT = '#e2542c'
const CREAM = '#f7f3ec'
const GOLD = '#e9b872'

/** 圆角版（桌面/普通图标用），透明圆角外区域 */
function roundedSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect x="0" y="0" width="512" height="512" rx="112" fill="${INK}"/>
  <rect x="96" y="96" width="320" height="320" rx="88" fill="${ACCENT}"/>
  <path d="M226 186 L330 256 L226 326 Z" fill="${CREAM}" stroke="${CREAM}" stroke-width="20" stroke-linejoin="round"/>
  <circle cx="392" cy="124" r="26" fill="${GOLD}"/>
</svg>`
}

/** 满版版（maskable 用），安全区域在中心 80% */
function maskableSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect x="0" y="0" width="512" height="512" fill="${INK}"/>
  <rect x="116" y="116" width="280" height="280" rx="78" fill="${ACCENT}"/>
  <path d="M230 196 L322 256 L230 316 Z" fill="${CREAM}" stroke="${CREAM}" stroke-width="18" stroke-linejoin="round"/>
  <circle cx="376" cy="140" r="22" fill="${GOLD}"/>
</svg>`
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="0" y="0" width="64" height="64" rx="15" fill="${INK}"/>
  <rect x="12" y="12" width="40" height="40" rx="12" fill="${ACCENT}"/>
  <path d="M28 23 L42 32 L28 41 Z" fill="${CREAM}" stroke="${CREAM}" stroke-width="3" stroke-linejoin="round"/>
</svg>
`
writeFileSync(join(root, 'public', 'favicon.svg'), favicon)

async function render(svg, size, file) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(join(iconDir, file))
  console.log('生成', file, `${size}x${size}`)
}

await render(roundedSvg(), 192, 'icon-192.png')
await render(roundedSvg(), 512, 'icon-512.png')
await render(roundedSvg(), 180, 'apple-touch-icon.png')
await render(maskableSvg(), 512, 'icon-maskable-512.png')
