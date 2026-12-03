import Hero from '../components/Hero';
import Skills from '../components/Skills';
import { Experience, Education } from '../components/Timeline';
import Projects from '../components/Projects';
import BlogPreview from '../components/BlogPreview';
import Contact from '../components/Contact';

export default function Home() {
  return (
    <>
      <Hero />
      <div className="band">
        <Skills />
        <Experience />
      </div>
      <Projects />
      <BlogPreview />
      <div className="band band--alt">
        <Education />
        <Contact />
      </div>
    </>
  );
}
