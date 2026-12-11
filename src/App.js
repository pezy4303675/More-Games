import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { Analytics } from '@vercel/analytics/react';
import 'react-toastify/dist/ReactToastify.css';
import './firebase';

import './App.css';
import './ui-refresh.css';
import './index';

// Layout
import Container from './layout/Container';
import Navbar from './layout/Navbar';

// Pages
import AppDetalhe from './pages/AppDetalhe';
import Account from './pages/Account';
import Apps from './pages/Apps';
import Contacto from './pages/Contacto';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import Jogosdownload from './pages/Jogosdownload';
import Login from './pages/Login';
import Pagames from './pages/Pagames';
import Privacidade from './pages/Privacidade';
import Privacidadeflappycopter from './pages/Privacidadeflappycopter';
import Produto from './pages/Produto';
import Rewards from './pages/Rewards';
import Sobre from './pages/Sobre';
import TimeTracker from './components/TimeTracker';
import Redeem from './pages/Redeem';

const siteUrl = 'https://moregamess.vercel.app';
const pageMetadata = {
  '/': {
    title: 'More Games | Jogos online grátis',
    description: 'Jogue jogos online grátis no More Games. Explore jogos para navegador e divirta-se sem precisar instalar.'
  },
  '/jogos': {
    title: 'Jogos online grátis | More Games',
    description: 'Explore jogos online grátis no More Games e jogue direto no navegador.'
  },
  '/apps': {
    title: 'Apps | More Games',
    description: 'Descubra apps e jogos disponíveis no More Games.'
  },
  '/sobre': {
    title: 'Sobre o More Games',
    description: 'Conheça o More Games, um portal de jogos para navegador e diversão online.'
  },
  '/contacto': {
    title: 'Contato | More Games',
    description: 'Entre em contato com a equipe do More Games.'
  },
  '/privacidade': {
    title: 'Política de privacidade | More Games',
    description: 'Leia a política de privacidade do More Games.'
  },
  '/politicaflappycopter': {
    title: 'Política de privacidade – Flappy Copter | More Games'
  },
  '/login': {
    title: 'Entrar | More Games'
  },
  '/rewards': {
    title: 'Recompensas | More Games'
  },
  '/redeem': {
    title: 'Resgatar código | More Games'
  },
  '/conta': {
    title: 'Minha conta | More Games'
  },
  '/ranking': {
    title: 'Ranking | More Games'
  },
  '/dashboard': {
    title: 'Painel de administração | More Games'
  }
};

function SearchMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const metadata = pageMetadata[normalizedPath] || (
      normalizedPath.startsWith('/produto/') ||
      normalizedPath.startsWith('/app/') ||
      normalizedPath.startsWith('/jogos/')
        ? { title: 'More Games', description: 'Jogue e descubra mais no More Games.' }
        : pageMetadata['/']
    );
    const description = document.querySelector('meta[name="description"]');
    const canonical = document.querySelector('link[rel="canonical"]');

    document.title = metadata.title;
    if (description) description.content = metadata.description;
    if (canonical) canonical.href = `${siteUrl}${normalizedPath}`;
  }, [pathname]);

  return null;
}

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <Router>
      <SearchMetadata />
      <TimeTracker />
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      <Analytics />
      <div className='Appitem' data-theme={theme}>
      <Navbar
        setSearchQuery={setSearchQuery}
        theme={theme}
        onToggleTheme={() => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light')}
      />
      <Container>
        <Routes>
          <Route exact path='/' element={<Home searchQuery={searchQuery}/>}/>
          <Route path='/privacidade' element={<Privacidade/>}/>
          <Route path='/contacto' element={<Contacto/>}/>
          <Route path="/produto/:id" element={<Produto />} />
          <Route path="/apps" element={<Apps />} />
          <Route path="/app/:id" element={<AppDetalhe />} />
          <Route path="/jogos" element={<Pagames />} />
          <Route path="/jogos/:id" element={<Jogosdownload />} />
          <Route path="/politicaflappycopter" element={<Privacidadeflappycopter />} />
          <Route path="/login" element={<Login />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/redeem" element={<Redeem />} />
          <Route path="/conta" element={<Account />} />
          <Route path="/ranking" element={<Leaderboard />} />
          <Route path="/dashboard" element={
            localStorage.getItem('isAuthenticated') ? 
            <Dashboard /> : 
            <Navigate to="/login" replace />
          } />
        </Routes>
      </Container>
      </div>
    </Router>
  );
}

export default App;
