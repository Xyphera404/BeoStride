import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PostCard from '../../components/PostCard.jsx'
import { Empty, ErrorState, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { api } from '../../services/api.js'
import { formatDate } from '../../utils/format.js'

export function NewsPage() {
  useDocumentTitle('Vesti')
  const [state, setState] = useState({ loading: true, posts: [], error: null })
  const load = () => {
    setState({ loading: true, posts: [], error: null })
    api.posts({ limit: 50 }).then((posts) => setState({ loading: false, posts, error: null })).catch((e) => setState({ loading: false, posts: [], error: e.message }))
  }
  useEffect(() => {
    load()
  }, [])
  return (
    <>
      <div className="page-head"><div className="container"><h1>Vesti</h1><p>Obaveštenja, priče i najave iz organizacije maratona.</p></div></div>
      <section className="section">
        <div className="container">
          {state.loading ? <Loading /> : state.error ? <ErrorState message={state.error} onRetry={load} /> : state.posts.length === 0 ? <Empty title="Još nema objava" /> : (
            <div className="news-grid">{state.posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
          )}
        </div>
      </section>
    </>
  )
}

export function PostPage() {
  const { slug } = useParams()
  const [state, setState] = useState({ loading: true, post: null, error: null })
  useEffect(() => {
    setState({ loading: true, post: null, error: null })
    api.post(slug).then((post) => setState({ loading: false, post, error: null })).catch((e) => setState({ loading: false, post: null, error: e }))
  }, [slug])
  useDocumentTitle(state.post?.title)

  if (state.loading) return <Loading />
  if (state.error) {
    return (
      <section className="section container center">
        <h1>{state.error.status === 404 ? 'Objava nije pronađena' : 'Greška'}</h1>
        <p>{state.error.message}</p>
        <Link className="btn" to="/news">Sve vesti</Link>
      </section>
    )
  }
  const { post } = state
  return (
    <>
      <div className="page-head">
        <div className="container narrow" style={{ maxWidth: 900 }}>
          <time className="eyebrow">{formatDate(post.published_at)}</time>
          <h1 style={{ fontSize: 'clamp(2.4rem, 6vw, 4.4rem)' }}>{post.title}</h1>
          {post.author && <p>{post.author}</p>}
        </div>
      </div>
      <article className="section">
        <div className="container narrow article">
          {post.cover_image && <img src={post.cover_image} alt="" style={{ width: '100%', marginBottom: 32 }} />}
          {post.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          <p><Link className="btn btn-outline" to="/news">← Sve vesti</Link></p>
        </div>
      </article>
    </>
  )
}
