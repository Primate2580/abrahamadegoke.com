import { useEffect } from 'react'
import { Routes, Route, useLocation, Link } from 'react-router-dom'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Live from './pages/Live.jsx'
import Podcast from './pages/Podcast.jsx'
import Episode from './pages/Episode.jsx'
import About from './pages/About.jsx'
import Blog from './pages/Blog.jsx'
import Post from './pages/Post.jsx'
import Portfolio from './pages/Portfolio.jsx'
import Project from './pages/Project.jsx'
import Contact from './pages/Contact.jsx'
import Series from './pages/Series.jsx'
import SeriesDetail from './pages/SeriesDetail.jsx'
import Give from './pages/Give.jsx'
import Book from './pages/Book.jsx'
import MiniPlayer from './components/MiniPlayer.jsx'
import { useSite } from './lib/site.jsx'
import Admin from './pages/Admin.jsx'
import AnnouncementBar from './components/AnnouncementBar.jsx'

function NotFound() {
  const { t } = useSite()
  return (
    <section className="page-hero"><div className="wrap">
      <h1>{t('ui.notfound.title')}</h1>
      <p>{t('ui.notfound.text')} <Link to="/" className="inline-link">{t('ui.notfound.link')}</Link></p>
    </div></section>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const admin = pathname.startsWith('/admin')
  const { mode } = useSite()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  // dark mode applies to the public site only; the admin always stays light
  useEffect(() => { document.documentElement.dataset.mode = admin ? 'light' : mode }, [admin, mode])
  return (
    <>
      {!admin && <Header />}
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/live" element={<Live />} />
          <Route path="/podcast" element={<Podcast />} />
          <Route path="/podcast/:id" element={<Episode />} />
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Post />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/portfolio/:slug" element={<Project />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/series" element={<Series />} />
          <Route path="/series/:slug" element={<SeriesDetail />} />
          <Route path="/give" element={<Give />} />
          <Route path="/book" element={<Book />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!admin && <MiniPlayer />}
      {!admin && <AnnouncementBar />}
      {!admin && <Footer />}
    </>
  )
}
