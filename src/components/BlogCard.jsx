import { Link } from 'react-router-dom';
import { FaRegCalendarAlt, FaRegClock, FaArrowRight } from 'react-icons/fa';
import { formatDate, readingMinutes } from '../data/blog';
import { renderInline } from '../lib/inline';
import { Reveal } from './ui';

export default function BlogCard({ post, delay = 0 }) {
  return (
    <Reveal as="article" className="card-x blog-card" delay={delay}>
      <ul className="tags" aria-label="Topics">
        {post.tags.map((t) => (
          <li key={t} className="tag">
            {t}
          </li>
        ))}
      </ul>
      <h3 className="blog-card__title">
        <Link to={`/blog/${post.slug}`} className="stretched-link">
          {post.title}
        </Link>
      </h3>
      <p className="blog-card__excerpt">{renderInline(post.excerpt)}</p>
      <div className="blog-card__meta">
        <span>
          <FaRegCalendarAlt aria-hidden="true" /> {formatDate(post.date)}
        </span>
        <span>
          <FaRegClock aria-hidden="true" /> {readingMinutes(post)} min read
        </span>
        <span className="blog-card__go">
          Read <FaArrowRight aria-hidden="true" />
        </span>
      </div>
    </Reveal>
  );
}
