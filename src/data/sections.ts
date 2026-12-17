import type { SectionId } from '../types'

export interface SectionMeta {
  id: SectionId
  index: string
  name: string
  en: string
  glyph: string
  tagline: string
  description: string
  /** 版块主色 */
  accent: string
  /** 主色加深（用于文字、渐变收尾） */
  accentDeep: string
  /** 浅色底 */
  accentSoft: string
  /** 本版块发内容的推荐提示 */
  publishTip: string
}

export const SECTIONS: SectionMeta[] = [
  {
    id: 'cases',
    index: '01',
    name: '好案例',
    en: 'CASEBOOK',
    glyph: '案',
    tagline: '看得见的成交，拆得开的方法',
    description: '门店真实爆款案例复盘：选题、脚本、发布、转化全链路拆解，照着做就能复制。',
    accent: '#D9731A',
    accentDeep: '#8F430B',
    accentSoft: '#FBEEDF',
    publishTip: '写清背景、关键动作和结果数据，附上原视频或截图，方便其他门店照着复制。',
  },
  {
    id: 'persona',
    index: '02',
    name: '强人设',
    en: 'PERSONA',
    glyph: '人',
    tagline: '让顾客记住你，而不是只记住价格',
    description: '老板、店长、导购、安装师傅的人设定位、账号简介、固定栏目与口头禅，打造信任感。',
    accent: '#C2493F',
    accentDeep: '#7C241D',
    accentSoft: '#FBEAE7',
    publishTip: '可以放人设介绍视频、账号主页截图、固定栏目的选题表，写清适合哪类岗位。',
  },
  {
    id: 'shooting',
    index: '03',
    name: '拍摄教程',
    en: 'SHOOTING',
    glyph: '拍',
    tagline: '一部手机，拍出门店质感',
    description: '构图、运镜、光线、口播、脚本模板，拿起手机就能拍的实操步骤与示范视频。',
    accent: '#0E7A6A',
    accentDeep: '#074A41',
    accentSoft: '#E4F4F0',
    publishTip: '建议配演示视频或分镜图，写清机位、动作要领、常见错误和练习方法。',
  },
  {
    id: 'editing',
    index: '04',
    name: '剪辑教程',
    en: 'EDITING',
    glyph: '剪',
    tagline: '剪映实操，把素材剪成成交力',
    description: '从粗剪、字幕、卡点到封面、调色、导出，一步一步跟着剪，30 分钟出一条成片。',
    accent: '#2E5EA8',
    accentDeep: '#183869',
    accentSoft: '#E7EEF9',
    publishTip: '用「第几步 / 点哪里 / 效果参数」写清步骤，配上录屏会更容易学会。',
  },
  {
    id: 'live',
    index: '05',
    name: '直播陪跑',
    en: 'LIVE COACH',
    glyph: '播',
    tagline: '从不敢播，到天天播、场场有转化',
    description: '开播准备清单、留人话术、讲品节奏、复盘表格，陪你把每一场直播跑通。',
    accent: '#A63A5E',
    accentDeep: '#631E37',
    accentSoft: '#FAE9EF',
    publishTip: '适合放话术脚本、场控节奏表、复盘数据和陪跑排期，注明适用门店类型。',
  },
]

export const SECTION_MAP: Record<SectionId, SectionMeta> = SECTIONS.reduce(
  (acc, s) => {
    acc[s.id] = s
    return acc
  },
  {} as Record<SectionId, SectionMeta>,
)

export const SECTION_IDS = SECTIONS.map((s) => s.id)

export function isValidSection(id: string | undefined): id is SectionId {
  return !!id && SECTION_IDS.includes(id as SectionId)
}
