export type SectionId = 'cases' | 'persona' | 'shooting' | 'editing' | 'live'
export type PostType = 'article' | 'video'
export type PostStatus = 'published' | 'draft'

export interface MediaItem {
  type: 'image' | 'video'
  /** 云端为公开 URL；本机模式为 local://<id>；示例视频为 sample:<文件名> */
  url: string
  name?: string
  poster?: string
}

export interface Post {
  id: string
  section: SectionId
  type: PostType
  title: string
  summary: string
  content: string
  cover_url: string | null
  cover_variant: number
  media: MediaItem[]
  tags: string[]
  featured: boolean
  status: PostStatus
  author_name: string | null
  views: number
  created_at: string
  updated_at: string
}

export interface PostInput {
  section: SectionId
  type: PostType
  title: string
  summary: string
  content: string
  cover_url: string | null
  cover_variant: number
  media: MediaItem[]
  tags: string[]
  featured: boolean
  status: PostStatus
}

export interface AuthState {
  isAdmin: boolean
  email: string | null
}

export interface SignInResult {
  ok: boolean
  error?: string
}

export type BackendMode = 'cloud' | 'local'

export interface Backend {
  mode: BackendMode
  /** 列表：非管理员只会拿到已发布内容（云端由 RLS 强制） */
  listPosts(): Promise<Post[]>
  getPost(id: string): Promise<Post | null>
  createPost(input: PostInput): Promise<Post>
  updatePost(id: string, patch: Partial<PostInput>): Promise<Post>
  deletePost(id: string): Promise<void>
  incrementViews(id: string): Promise<void>
  /** 上传文件（图片已在调用前压缩），返回可访问 URL；onProgress 为 0-100 */
  uploadFile(file: Blob, fileName: string, folder: 'images' | 'videos', onProgress?: (pct: number) => void): Promise<string>
  /** 把存储中的地址转换为可渲染地址（本机 blob / 示例视频路径） */
  resolveUrl(url: string): Promise<string>
  /** 订阅内容变更（云端 Realtime / 本机跨标签页），返回取消订阅函数 */
  subscribe(onChange: () => void): () => void
  getSession(): Promise<AuthState>
  signIn(email: string, password: string): Promise<SignInResult>
  signOut(): Promise<void>
  onAuthChange(cb: (state: AuthState) => void): () => void
}
