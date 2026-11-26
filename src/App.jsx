import { useRef, useState, useCallback } from 'react';
import ProfileScene from './components/ProfileSchene';
import './App.css';

function App() {
  const [activeSection, setActiveSection] = useState('profile');
  const profileDomRef = useRef(null);
  const skillsDomRef = useRef(null);
  const dragHintDomRef = useRef(null);
  const scrollElRef = useRef(null);

  const scrollToPage = useCallback((pageIndex) => {
    const el = scrollElRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    el.scrollTo({
      top: pageIndex * maxScroll,
      behavior: 'smooth',
    });
  }, []);

  return (
    <main className="portfolio">
      <header className="navbar">
        <a
          className="brand"
          href="#profile"
          onClick={(e) => {
            e.preventDefault();
            scrollToPage(0);
          }}
        >
          Mawl
        </a>

        <nav>
          <a
            className={activeSection === 'profile' ? 'active' : ''}
            href="#profile"
            onClick={(e) => {
              e.preventDefault();
              scrollToPage(0);
            }}
          >
            Profile
          </a>
          <a
            className={activeSection === 'skills' ? 'active' : ''}
            href="#skills"
            onClick={(e) => {
              e.preventDefault();
              scrollToPage(1);
            }}
          >
            Skill
          </a>
          <a href="#experience">Karya</a>
          <a href="#contact">Kontak</a>
        </nav>

        <button className="cv-button">Unduh CV</button>
      </header>

      <section className="hero" id="profile">
        {/* Overlay HTML Section Profile */}
        <div className="hero-content" ref={profileDomRef}>
          <span className="eyebrow">Welcome to my Portofolio</span>

          <h1>
            Muhamad Wahyu Maulana
            <br />
          </h1>

          <h2>AI & Fullstack Developer</h2>

          <p>
            Satu atau dua kalimat tentang kamu, spesialisasi,
            dan nilai yang kamu bawa ke tim.
          </p>

          <div className="hero-actions">
            <button
              className="primary-button"
              onClick={() => scrollToPage(1)}
            >
              Lihat Skill
            </button>
            <button className="secondary-button">Hubungi Aku</button>
          </div>
        </div>

        {/* Overlay HTML Section Skills (Datang dari depan saat scroll) */}
        <div
          className="skills-overlay"
          ref={skillsDomRef}
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <span className="eyebrow">TECH STACK & TOOLS</span>
          <h2>Skills & Technologies</h2>
          <p>
            Scroll ke bawah untuk menjatuhkan logo skill 3D — klik & drag untuk
            melempar atau menyusun ulang balok skill.
          </p>
        </div>

        <div className="hero-3d">
          <ProfileScene
            profileDomRef={profileDomRef}
            skillsDomRef={skillsDomRef}
            dragHintDomRef={dragHintDomRef}
            onSectionChange={setActiveSection}
            scrollElRef={scrollElRef}
          />

          <div className="drag-hint" ref={dragHintDomRef}>
            <span className="hint-dot" />
            <span className="hint-text">Drag & drop huruf-nya</span>
          </div>
        </div>
      </section>

      <footer className="hero-footer">
        <span>
          {activeSection === 'profile'
            ? 'Scroll ke bawah untuk melihat Skills'
            : 'Scroll ke atas untuk kembali ke Profile'}
        </span>
        <span>Bandung, Indonesia</span>
      </footer>
    </main>
  );
}

export default App;