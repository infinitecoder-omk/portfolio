import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/ui';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="page">
      <div className="site-container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Not found' }]} />
        <div className="notfound">
          <p className="notfound__code grad-text">404</p>
          <h1>That page does not exist</h1>
          <p className="muted">The link may be broken, or the page may have moved.</p>
          <div className="hero__cta" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn-x btn-x--primary">
              Back to home
            </Link>
            <Link to="/blog" className="btn-x btn-x--outline">
              Read the blog
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
