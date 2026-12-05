import { Link } from 'react-router-dom'
import { formatDate } from '../utils/format.js'

export default function PostCard({ post, big }) {
  return (
    <Link to={`/news/${post.slug}`} className={`news-item ${big ? 'big' : ''}`}>
      {post.cover_image && (
        <div className="cover">
          <img src={post.cover_image} alt="" loading="lazy" />
        </div>
      )}
      <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
      <h3>{post.title}</h3>
      {post.excerpt && <p>{post.excerpt}</p>}
    </Link>
  )
}
