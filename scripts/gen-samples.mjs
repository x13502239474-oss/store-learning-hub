// 生成示例短视频（门店学习站内自带的示范片段）
// 依赖：本机 ffmpeg + Windows 自带中文字体。生成结果已提交到 public/samples，构建时无需再运行。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'public', 'samples')
mkdirSync(outDir, { recursive: true })

const SERIF = 'C\\:/Windows/Fonts/NotoSerifSC-VF.ttf'
const SANS = 'C\\:/Windows/Fonts/msyhbd.ttc'
const INK = '0x1C1917'
const CREAM = '0xF7F3EC'
const MUTED = '0xA8A29A'

/** @type {Array<{file:string, accent:string, slides:Array<{eyebrow:string,title:string,sub:string}>}>} */
const CLIPS = [
  {
    file: 'persona-demo.mp4',
    accent: '0xE0674F',
    slides: [
      { eyebrow: '强人设 · 示范片段', title: '老板的第一条自我介绍', sub: '我是谁 → 我帮过谁 → 我坚持什么' },
      { eyebrow: '第一句 · 我是谁', title: '我是老赖不赖门窗的老陈', sub: '在本地做门窗 12 年，店就在 XX 路' },
      { eyebrow: '第二句 · 我帮过谁', title: '600 多户家庭的选择', sub: 'XX 小区、XX 花园都有我们装的窗' },
      { eyebrow: '第三句 · 我坚持什么', title: '先量尺，再报价', sub: '不玩低价套路，装完 7 天内必回访' },
    ],
  },
  {
    file: 'shooting-demo.mp4',
    accent: '0x14A08C',
    slides: [
      { eyebrow: '拍摄教程 · 示范片段', title: '门店口播怎么拍', sub: '机位 · 提词 · 光线，15 分钟上手' },
      { eyebrow: '01 机位', title: '手机与眼睛齐平', sub: '半身入画，人物放在画面右侧三分之一' },
      { eyebrow: '02 光线', title: '面朝门口或窗边', sub: '让光打在脸上，避开头顶射灯与逆光' },
      { eyebrow: '老赖不赖 / 美百年门店学习', title: '完整步骤见图文教程', sub: '拿起手机，现在就拍第一条' },
    ],
  },
  {
    file: 'editing-demo.mp4',
    accent: '0x4A7FD0',
    slides: [
      { eyebrow: '剪辑教程 · 示范片段', title: '剪映 30 分钟出片流程', sub: '粗剪 → 字幕 → 封面 → 导出' },
      { eyebrow: '01 粗剪', title: '先删废话，再调节奏', sub: '保留开头 3 秒钩子，单镜头不超过 5 秒' },
      { eyebrow: '02 字幕', title: '自动识别加上重点放大', sub: '关键词放大到 1.3 倍，用版块主色标注' },
      { eyebrow: '老赖不赖 / 美百年门店学习', title: '完整流程见图文教程', sub: '跟着步骤剪，30 分钟出一条成片' },
    ],
  },
  {
    file: 'live-demo.mp4',
    accent: '0xC2577E',
    slides: [
      { eyebrow: '直播陪跑 · 示范片段', title: '开播前 7 天陪跑清单', sub: '从 0 到第一场 2 小时直播' },
      { eyebrow: 'D-7 至 D-4', title: '定主题、搭场景、写脚本', sub: '先备好 3 个主推款和 5 个常见问题' },
      { eyebrow: 'D-3 至 D-1', title: '彩排两遍，检查网络灯光', sub: '至少完整彩排 1 次，把话术念顺' },
      { eyebrow: '老赖不赖 / 美百年门店学习', title: '完整清单见图文教程', sub: '照着清单打勾，开播不慌' },
    ],
  },
]

function buildFilter(accent, slides) {
  const seg = 12 / slides.length
  const parts = []
  // 左侧色条 + 上下细线装饰
  parts.push(`drawbox=x=88:y=168:w=8:h=384:color=${accent}:t=fill`)
  parts.push(`drawbox=x=124:y=168:w=1068:h=2:color=${accent}@0.55:t=fill`)
  parts.push(`drawbox=x=124:y=550:w=1068:h=2:color=0xFFFFFF@0.12:t=fill`)
  slides.forEach((s, i) => {
    const from = (i * seg).toFixed(2)
    const to = ((i + 1) * seg).toFixed(2)
    const en = `enable='between(t,${from},${to})'`
    parts.push(`drawtext=fontfile='${SANS}':text='${s.eyebrow}':fontcolor=${accent}:fontsize=26:x=124:y=200:${en}`)
    parts.push(`drawtext=fontfile='${SERIF}':text='${s.title}':fontcolor=${CREAM}:fontsize=68:x=124:y=268:${en}`)
    parts.push(`drawtext=fontfile='${SANS}':text='${s.sub}':fontcolor=${MUTED}:fontsize=30:x=124:y=392:${en}`)
    parts.push(
      `drawtext=fontfile='${SANS}':text='门店短视频与直播实战 · 门店学习站':fontcolor=0x6F6A62:fontsize=22:x=124:y=600:${en}`,
    )
  })
  return parts.join(',')
}

for (const clip of CLIPS) {
  const duration = 12
  const out = join(outDir, clip.file)
  const filter = buildFilter(clip.accent, clip.slides)
  const args = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=c=${INK}:s=1280x720:r=24:d=${duration}`,
    '-vf',
    filter,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '27',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    out,
  ]
  console.log('生成', clip.file, '...')
  execFileSync('ffmpeg', args, { stdio: 'inherit' })
  // 首帧封面
  const poster = join(outDir, clip.file.replace('.mp4', '-poster.jpg'))
  execFileSync(
    'ffmpeg',
    ['-y', '-hide_banner', '-loglevel', 'error', '-i', out, '-vframes', '1', '-q:v', '4', poster],
    { stdio: 'inherit' },
  )
  if (!existsSync(out)) throw new Error('ffmpeg 未生成 ' + out)
}
console.log('示例视频生成完成')
