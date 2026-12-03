import { Link } from 'react-router-dom';
import { FaArrowRight } from 'react-icons/fa';
import { posts } from '../data/blog';
import BlogCard from './BlogCard';
import { SectionHeading } from './ui';

export default function BlogPreview() {
  return (
    <section id="blog" className="section" aria-labelledby="blog-heading">
      <div className="site-container">
        <SectionHeading
          id="blog-heading"
          eyebrow="Writing"
          title="From the Blog"
          desc="Short, practical notes on web development, with copy-ready code."
        />
        <div className="blog-grid">
          {posts.slice(0, 2).map((p, i) => (
            <BlogCard key={p.slug} post={p} delay={i * 80} />
          ))}
        </div>
        <div className="center">
          <Link to="/blog" className="btn-x btn-x--outline">
            View all posts <FaArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
