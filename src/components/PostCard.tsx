import { Link } from 'react-router-dom'
import { SECTION_MAP } from '../data/sections'
import type { Post } from '../types'
import { formatDate, formatViews } from '../lib/utils'
import { CoverArt } from './CoverArt'
import { Icon } from './Icon'

export function TypeBadge({ type }: { type: Post['type'] }) {
  return (
    <span className={`type-badge type-badge--${type}`}>
      <Icon name={type === 'video' ? 'play' : 'image'} size={12} strokeWidth={2} />
      {type === 'video' ? '视频' : '图文'}
    </span>
  )
}

export function PostMeta({ post }: { post: Post }) {
  return (
    <div className="post-meta">
      {post.author_name && <span className="post-meta-author">{post.author_name}</span>}
      <span>{formatDate(post.created_at)}</span>
      <span className="post-meta-views">
        <Icon name="eye" size={13} />
        {formatViews(post.views)}
      </span>
    </div>
  )
}

export function PostCard({
  post,
  variant = 'grid',
}: {
  post: Post
  variant?: 'grid' | 'featured'
}) {
  const meta = SECTION_MAP[post.section]

  if (variant === 'featured') {
    return (
      <Link
        to={`/post/${post.id}`}
        className="post-card post-card--featured"
        style={{ ['--accent' as string]: meta.accent, ['--accent-soft' as string]: meta.accentSoft }}
      >
        <div className="post-card-cover">
          <CoverArt section={post.section} variant={post.cover_variant} coverUrl={post.cover_url} />
          <div className="post-card-flags">
            <TypeBadge type={post.type} />
            {post.status === 'draft' && <span className="flag flag--draft">草稿</span>}
          </div>
          {post.featured && (
            <span className="flag flag--featured">
              <Icon name="spark" size={12} />
              精选案例
            </span>
          )}
        </div>
        <div className="post-card-body">
          <span className="kicker">
            {meta.index} / {meta.name}
          </span>
          <h3 className="post-card-title">{post.title}</h3>
          <p className="post-card-summary">{post.summary}</p>
          {post.tags.length > 0 && (
            <div className="tag-row">
              {post.tags.slice(0, 3).map((t) => (
                <span className="tag" key={t}>
                  #{t}
                </span>
              ))}
            </div>
          )}
          <div className="post-card-foot">
            <PostMeta post={post} />
            <span className="read-more">
              查看详情
              <Icon name="chevronRight" size={15} />
            </span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={`/post/${post.id}`}
      className="post-card post-card--grid"
      style={{ ['--accent' as string]: meta.accent, ['--accent-soft' as string]: meta.accentSoft }}
    >
      <div className="post-card-cover">
        <CoverArt section={post.section} variant={post.cover_variant} coverUrl={post.cover_url} />
        <div className="post-card-flags">
          <TypeBadge type={post.type} />
          {post.status === 'draft' && <span className="flag flag--draft">草稿</span>}
        </div>
      </div>
      <div className="post-card-body">
        <h3 className="post-card-title">{post.title}</h3>
        <p className="post-card-summary">{post.summary}</p>
        <div className="post-card-foot">
          <PostMeta post={post} />
        </div>
      </div>
    </Link>
  )
}
