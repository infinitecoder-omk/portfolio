import { useMemo, useState } from 'react';
import { posts } from '../data/blog';
import BlogCard from '../components/BlogCard';
import { Breadcrumbs, SectionHeading } from '../components/ui';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function Blog() {
  useDocumentTitle('Blog');
  const tags = useMemo(() => ['All', ...new Set(posts.flatMap((p) => p.tags))], []);
  const [tag, setTag] = useState('All');
  const visible = tag === 'All' ? posts : posts.filter((p) => p.tags.includes(tag));

  return (
    <div className="page">
      <div className="site-container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Blog' }]} />
        <SectionHeading
          id="blog-title"
          eyebrow="Writing"
          title="Blog"
          desc="Short, practical notes on web development, with copy-ready code."
        />

        <div className="seg seg--wrap" role="group" aria-label="Filter posts by topic">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              className={`seg__btn${tag === t ? ' is-active' : ''}`}
              aria-pressed={tag === t}
              onClick={() => setTag(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="blog-grid">
          {visible.map((p, i) => (
            <BlogCard key={p.slug} post={p} delay={i * 70} />
          ))}
        </div>
      </div>
    </div>
  );
}
