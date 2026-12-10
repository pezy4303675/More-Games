import React, { useState, useEffect } from "react";
import { NavbarData } from "./NavbarData";
import { Link, NavLink } from "react-router-dom";
import { Gamepad2, Gift, Home, LogIn, Menu, Moon, RefreshCcw, Smartphone, Sun, Ticket, User, X } from "lucide-react";
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { db, googleAuth } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import { savePlayerProgress } from "../playerProgress";
import favicon from '../imgs/ChatGPT_Image_9_04_2025__13_54_52-removebg-preview.png'
import logo from '../imgs/logo.png'

function Navbar({ setSearchQuery, theme, onToggleTheme }) {
  const [query, setQuery] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showRecoverModal, setShowRecoverModal] = useState(false);
  const [recoverId, setRecoverId] = useState("");
  const [recoverError, setRecoverError] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    // Busca o ID do Jogador gerado pelo TimeTracker
    const id = localStorage.getItem('playerId');
    if (id) setPlayerId(id);

    // Listener para mudanças no localStorage (caso o TimeTracker gere um novo ID)
    const handleStorageChange = () => {
      const newId = localStorage.getItem('playerId');
      if (newId) setPlayerId(newId);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('player-progress-updated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('player-progress-updated', handleStorageChange);
    };
  }, []);

  useEffect(() => onAuthStateChanged(googleAuth, (user) => {
    setAuthUser(user);
    setAuthReady(true);
  }, (error) => {
    console.error("Erro ao verificar sessão Google:", error);
    toast.error("Não foi possível verificar a sessão Google.");
    setAuthReady(true);
  }), []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithPopup(googleAuth, new GoogleAuthProvider());
      toast.success("Sessão iniciada no More Games. O login nos jogos é separado.");
    } catch (error) {
      console.error("Erro ao iniciar sessão Google:", error);
      if (error.code !== "auth/popup-closed-by-user") {
        const message = error.code === "auth/operation-not-allowed"
          ? "Ativa o login Google nas definições de autenticação do Firebase."
          : error.code === "auth/unauthorized-domain"
            ? "Este domínio ainda não está autorizado no Firebase Authentication."
            : "Não foi possível iniciar sessão com Google. Tenta novamente.";
        toast.error(message);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await signOut(googleAuth);
      toast.success("Sessão terminada.");
    } catch (error) {
      console.error("Erro ao terminar sessão Google:", error);
      toast.error("Não foi possível terminar sessão. Tenta novamente.");
    }
  };

  const handleSearch = (e) => {
    setQuery(e.target.value);
    setSearchQuery(e.target.value);
  };

  const handleRecoverAccount = async () => {
    setRecoverError("");
    if (!recoverId.trim()) return;

    try {
      const userRef = doc(db, 'playerAccounts', recoverId.trim().toUpperCase());
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const data = userDoc.data();
        const recoveredPlayerId = data.playerId || recoverId.trim().toUpperCase();
        const recoveredTime = Number(data.timeOnSite) || 0;
        await savePlayerProgress(recoveredPlayerId, recoveredTime);
        setPlayerId(recoveredPlayerId);
        setShowRecoverModal(false);
        setRecoverId("");
        alert(`Conta recuperada com sucesso! Você tem ${Math.floor(recoveredTime / 60)}h ${recoveredTime % 60}min.`);
        window.location.reload(); // Recarrega para atualizar o contador global
      } else {
        setRecoverError("ID de Jogador não encontrado.");
      }
    } catch (error) {
      console.error("Erro ao recuperar conta:", error);
      setRecoverError("Erro ao procurar conta. Tente novamente.");
    }
  };

  return (
    <>
      <div className="navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" className="logo-container">
            <img src={logo} alt="Logo" className="logo" draggable="false" />
          </Link>
        </div>

        <div className="navbar-center">
          <div className="searchbar">
            <img src={favicon} alt="Search icon" className="search-icon" draggable="false" />
            <input
              type="text"
              placeholder="Pesquisar jogos e categorias..."
              value={query}
              onChange={handleSearch}
              className="search-input"
            />
          </div>
        </div>

        <div className="navbar-right">
          <div className="nav-links">
            {NavbarData.map((val, key) => (
              <NavLink
                to={val.link}
                key={key}
                className="nav-link"
                title={val.link.replace('/', '') || 'Início'}
              >
                {val.icon}
              </NavLink>
            ))}
          </div>

          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Ativar modo ${theme === "light" ? "escuro" : "claro"}`}
            title={`Modo ${theme === "light" ? "escuro" : "claro"}`}
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {authReady && (
            <div className="google-auth">
              {authUser ? (
                <>
                  <span className="google-auth-user" title={authUser.email || authUser.displayName}>
                    <User size={15} />
                    <span>{authUser.displayName || authUser.email}</span>
                  </span>
                  <button type="button" className="google-auth-button" onClick={handleGoogleSignOut}>
                    Sair
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="google-auth-button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  aria-label="Entrar com Google no More Games"
                  title="Entrar com Google no More Games; não inicia sessão nos jogos"
                >
                  <LogIn size={16} />
                  <span>{isSigningIn ? "A entrar..." : "Entrar com Google"}</span>
                </button>
              )}
            </div>
          )}

          <div className="player-id-badge">
            <div className="id-info">
              <User size={14} />
              <span className="id-text">{playerId || "..."}</span>
            </div>
            <button onClick={() => setShowRecoverModal(true)} className="recover-btn" title="Recuperar Horas">
              <RefreshCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fechar menu"
        />
      )}
      <aside className={`game-sidebar${sidebarOpen ? " is-open" : ""}`} aria-label="Navegação do site">
        <div className="game-sidebar-heading">Explorar</div>
        {[
          { label: "Início", to: "/", icon: Home },
          { label: "Jogos", to: "/jogos", icon: Gamepad2 },
          { label: "Apps", to: "/apps", icon: Smartphone },
          { label: "Recompensas", to: "/rewards", icon: Gift },
          { label: "Resgatar código", to: "/redeem", icon: Ticket },
          { label: "Meu perfil", to: "/conta", icon: User }
        ].map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `game-sidebar-link${isActive ? " active" : ""}`}
            onClick={() => setSidebarOpen(false)}
            title={label}
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </aside>

      {showRecoverModal && (
        <div className="modal-overlay">
          <div className="recover-modal">
            <div className="modal-header">
              <h3>Recuperar Conta</h3>
              <button onClick={() => setShowRecoverModal(false)} className="close-btn">
                <X size={24} />
              </button>
            </div>
            
            <div className="modal-body">
              <p className="modal-description">
                Perdeu o acesso? Introduza o seu <strong>ID de Jogador</strong> para restaurar o seu tempo acumulado.
              </p>
              
              <div className="input-group">
                <label>ID de Jogador</label>
                <input 
                  type="text" 
                  placeholder="EX: MORE-A1B2C3D" 
                  value={recoverId} 
                  onChange={(e) => setRecoverId(e.target.value)} 
                  className="recover-input"
                />
              </div>

              {recoverError && (
                <div className="error-badge">
                  {recoverError}
                </div>
              )}

              <button onClick={handleRecoverAccount} className="confirm-recover-btn">
                RESTAURAR AGORA
              </button>
              
              <p className="modal-footer-text">
                O seu ID atual será substituído pelo ID recuperado.
              </p>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .navbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 2rem;
          background: rgba(19, 20, 30, 0.85);
          backdrop-filter: blur(12px);
          position: sticky;
          top: 10px;
          z-index: 1000;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.05);
          margin: 0 15px;
          border-radius: 18px;
          gap: 1.5rem;
        }

        .navbar-left {
          flex: 0 0 auto;
        }

        .navbar-center {
          flex: 1;
          display: flex;
          justify-content: center;
          max-width: 500px;
        }

        .navbar-right {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }

        .logo {
          width: 90px;
          height: auto;
          transition: transform 0.3s ease;
        }

        .logo:hover {
          transform: scale(1.05);
        }

        .searchbar {
          display: flex;
          align-items: center;
          background: rgba(255, 255, 255, 0.07);
          border-radius: 14px;
          padding: 0.6rem 1.2rem;
          width: 100%;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .searchbar:focus-within {
          background: rgba(255, 255, 255, 0.12);
          border-color: rgba(104, 66, 255, 0.5);
          box-shadow: 0 0 20px rgba(104, 66, 255, 0.15);
          transform: translateY(-1px);
        }

        .search-icon {
          width: 18px;
          height: 18px;
          margin-right: 0.8rem;
          opacity: 0.6;
        }

        .search-input {
          background: transparent;
          border: none;
          color: white;
          width: 100%;
          font-size: 0.9rem;
          outline: none;
        }

        .nav-links {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .nav-link {
          color: rgba(255, 255, 255, 0.6);
          padding: 0.6rem;
          border-radius: 10px;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .nav-link:hover, .nav-link.active {
          color: white;
          background: rgba(104, 66, 255, 0.15);
        }

        .player-id-badge {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          background: linear-gradient(135deg, rgba(104, 66, 255, 0.25), rgba(104, 66, 255, 0.1));
          padding: 0.5rem 0.9rem;
          border-radius: 12px;
          border: 1px solid rgba(104, 66, 255, 0.4);
          color: white;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        .google-auth {
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }

        .google-auth-user {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          max-width: 130px;
          overflow: hidden;
          color: white;
          font-size: 0.75rem;
        }

        .google-auth-user span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .google-auth-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.5rem 0.65rem;
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.08);
          color: white;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
          cursor: pointer;
        }

        .google-auth-button:hover:not(:disabled) {
          background: rgba(104, 66, 255, 0.35);
        }

        .google-auth-button:disabled {
          cursor: wait;
          opacity: 0.65;
        }

        .id-info {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.75rem;
          font-family: 'JetBrains Mono', monospace;
          font-weight: 700;
        }

        .recover-btn {
          background: rgba(255, 255, 255, 0.1);
          border: none;
          color: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 0.35rem;
          border-radius: 6px;
          transition: all 0.3s;
        }

        .recover-btn:hover {
          background: #6842ff;
          transform: rotate(180deg);
        }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(10, 11, 18, 0.92);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 9999;
          backdrop-filter: blur(10px);
          padding: 20px;
        }

        .recover-modal {
          background: var(--surface);
          width: 100%;
          max-width: 420px;
          border-radius: 24px;
          border: 1px solid var(--line);
          box-shadow: 0 30px 60px rgba(0,0,0,0.5);
          animation: modalAppear 0.3s ease-out;
        }

        @keyframes modalAppear {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }

        .modal-header {
          padding: 1.5rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--line);
        }

        .modal-body { padding: 2rem; color: var(--text-primary); }
        .modal-description { color: var(--text-muted); font-size: 0.9rem; line-height: 1.6; margin-bottom: 1.5rem; }
        .input-group label { display: block; color: #6842ff; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; margin-bottom: 0.5rem; }
        
        .recover-input {
          width: 100%;
          padding: 1rem;
          background: var(--surface-raised);
          border: 2px solid rgba(104, 66, 255, 0.2);
          border-radius: 12px;
          color: var(--text-primary);
          font-family: monospace;
          font-size: 1.1rem;
          text-transform: uppercase;
        }

        .confirm-recover-btn {
          width: 100%;
          padding: 1rem;
          background: #6842ff;
          border: none;
          border-radius: 12px;
          color: white;
          font-weight: 700;
          cursor: pointer;
          margin-top: 1rem;
          transition: 0.3s;
        }

        .confirm-recover-btn:hover { background: #7c5cff; transform: translateY(-2px); }

        @media (max-width: 1100px) {
          .navbar-center { max-width: 300px; }
          .id-text { display: none; }
          .player-id-badge { padding: 0.5rem; }
        }

        @media (max-width: 768px) {
          .navbar {
            box-sizing: border-box;
            width: calc(100% - 24px);
            height: auto;
            flex-wrap: wrap;
            padding: 0.65rem 0.75rem;
            margin: 0 12px;
            border-radius: 14px;
            top: 0;
            gap: 0.6rem;
          }
          .navbar-center {
            display: flex;
            order: 3;
            flex: 1 0 100%;
            max-width: none;
          }
          .navbar-right { gap: 0.4rem; }
          .nav-links { gap: 0.15rem; }
          .nav-link { padding: 0.4rem; }
          .google-auth-button[aria-label] span { display: none; }
          .google-auth-button { padding: 0.45rem; }
          .google-auth-user { display: none; }
          .logo { width: 62px; }
          .searchbar { padding: 0.55rem 0.8rem; }
          .search-icon { width: 16px; height: 16px; }
        }

        @media (max-width: 420px) {
          .navbar {
            width: calc(100% - 16px);
            margin: 0 8px;
            padding: 0.55rem;
          }
          .navbar-right { gap: 0.2rem; }
          .nav-link { padding: 0.3rem; }
          .player-id-badge { gap: 0.3rem; padding: 0.35rem; }
          .id-info svg { display: none; }
          .logo { width: 56px; }
        }
      `}</style>
    </>
  );
}

export default Navbar;
