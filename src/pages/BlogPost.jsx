import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaRegCalendarAlt, FaRegClock, FaLink, FaWhatsapp, FaRobot, FaArrowLeft, FaArrowRight, FaCheck } from 'react-icons/fa';
import { formatDate, getPost, posts, readingMinutes } from '../data/blog';
import PostBody from '../components/PostBody';
import { Breadcrumbs } from '../components/ui';
import NotFound from './NotFound';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { copyText } from '../lib/clipboard';
import { renderInline } from '../lib/inline';
import { openChat } from '../lib/chatBus';

export default function BlogPost() {
  const { slug } = useParams();
  const post = getPost(slug);
  useDocumentTitle(post?.title);

  const barRef = useRef(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // reading progress for this article
  useEffect(() => {
    if (!post) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      barRef.current?.style.setProperty('--read', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [post]);

  if (!post) return <NotFound />;

  const index = posts.findIndex((p) => p.slug === post.slug);
  const prev = posts[index + 1];
  const next = posts[index - 1];
  const url = window.location.href;

  const copyLink = async () => {
    if (await copyText(url)) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    }
  };

  return (
    <div className="page">
      <div className="read-progress" ref={barRef} aria-hidden="true" />
      <article className="site-container post">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Blog', to: '/blog' }, { label: post.title }]} />

        <header className="post__head">
          <ul className="tags" aria-label="Topics">
            {post.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
          <h1 className="post__title">{post.title}</h1>
          <p className="post__lead">{renderInline(post.excerpt)}</p>
          <div className="blog-card__meta">
            <span>
              <FaRegCalendarAlt aria-hidden="true" /> {formatDate(post.date)}
            </span>
            <span>
              <FaRegClock aria-hidden="true" /> {readingMinutes(post)} min read
            </span>
          </div>
        </header>

        <PostBody blocks={post.content} />

        <footer className="post__foot">
          <div className="post__share">
            <span>Share or ask:</span>
            <button type="button" className="btn-x btn-x--outline btn-x--sm" onClick={copyLink}>
              {linkCopied ? <FaCheck aria-hidden="true" /> : <FaLink aria-hidden="true" />} {linkCopied ? 'Link copied' : 'Copy link'}
            </button>
            <a
              className="btn-x btn-x--outline btn-x--sm"
              href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp aria-hidden="true" /> Share on WhatsApp
            </a>
            <button type="button" className="btn-x btn-x--outline btn-x--sm" onClick={() => openChat('Tell me about your blog posts')}>
              <FaRobot aria-hidden="true" /> Ask my AI
            </button>
          </div>

          <nav className="post__nav" aria-label="More posts">
            {prev ? (
              <Link to={`/blog/${prev.slug}`} className="card-x post__nav-item">
                <small>
                  <FaArrowLeft aria-hidden="true" /> Older
                </small>
                <span>{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={`/blog/${next.slug}`} className="card-x post__nav-item post__nav-item--next">
                <small>
                  Newer <FaArrowRight aria-hidden="true" />
                </small>
                <span>{next.title}</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </footer>
      </article>
    </div>
  );
}
