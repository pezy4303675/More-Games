import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { Clock3, Gamepad2, Gift, History, User } from 'lucide-react';
import FriendsPanel from '../components/FriendsPanel';
import { googleAuth, progressDb } from '../firebase';
import { saveLeaderboardPreference } from '../playerProgress';
import styles from './Account.module.css';

function formatDate(timestamp) {
  const date = typeof timestamp?.toDate === 'function' ? timestamp.toDate() : null;
  return date
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
    : 'Data indisponível';
}

function Account() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [progress, setProgress] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(false);
  const [savingLeaderboardPreference, setSavingLeaderboardPreference] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  useEffect(() => onAuthStateChanged(googleAuth, (currentUser) => {
    setUser(currentUser);
    setAuthReady(true);
  }, (authError) => {
    console.error('Erro ao verificar a conta:', authError);
    setError('Não foi possível verificar a sessão. Atualiza a página e tenta novamente.');
    setAuthReady(true);
  }), []);

  useEffect(() => {
    if (!user) {
      setProgress(null);
      setHistory([]);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    const updateLocalProgress = () => {
      setProgress((currentProgress) => ({
        ...currentProgress,
        playerId: localStorage.getItem('playerId') || currentProgress?.playerId,
        timeOnSite: Number.parseInt(localStorage.getItem('timeOnSite') || '0', 10),
        leaderboardOptIn: localStorage.getItem('leaderboardOptIn') === 'true'
      }));
      setLeaderboardOptIn(localStorage.getItem('leaderboardOptIn') === 'true');
    };
    window.addEventListener('player-progress-updated', updateLocalProgress);

    const loadAccount = async () => {
      try {
        const progressRef = doc(progressDb, 'playerProgress', user.uid);
        const historyRef = collection(progressDb, 'playerProgress', user.uid, 'history');
        const [progressSnapshot, historySnapshot] = await Promise.all([
          getDoc(progressRef),
          getDocs(query(historyRef, orderBy('createdAt', 'desc'), limit(50)))
        ]);

        if (cancelled) return;
        setProgress(progressSnapshot.exists()
          ? progressSnapshot.data()
          : {
            playerId: localStorage.getItem('playerId'),
            timeOnSite: Number.parseInt(localStorage.getItem('timeOnSite') || '0', 10),
            leaderboardOptIn: false
          });
        setLeaderboardOptIn(progressSnapshot.exists()
          && progressSnapshot.data().leaderboardOptIn === true);
        setHistory(historySnapshot.docs.map((historyDoc) => ({
          id: historyDoc.id,
          ...historyDoc.data()
        })));
      } catch (loadError) {
        console.error('Erro ao carregar perfil e histórico:', loadError);
        if (!cancelled) {
          setError(loadError.code === 'permission-denied'
            ? 'O Firestore recusou o acesso ao histórico. Confirma as regras para playerProgress/{uid}/history/{entryId}.'
            : 'Não foi possível carregar o histórico. Confirma que o Firestore está criado e acessível.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadAccount();
    return () => {
      cancelled = true;
      window.removeEventListener('player-progress-updated', updateLocalProgress);
    };
  }, [user]);

  const handleLeaderboardPreferenceChange = async (event) => {
    const enabled = event.target.checked;
    setSavingLeaderboardPreference(true);
    setLeaderboardError('');
    try {
      await saveLeaderboardPreference(enabled);
      setLeaderboardOptIn(enabled);
      setProgress((currentProgress) => ({ ...currentProgress, leaderboardOptIn: enabled }));
    } catch (preferenceError) {
      console.error('Erro ao atualizar participação no ranking:', preferenceError);
      setLeaderboardError('Não foi possível guardar a preferência. Confirma as regras do Firestore.');
    } finally {
      setSavingLeaderboardPreference(false);
    }
  };

  if (!authReady) {
    return <main className={styles.page}><p>A carregar a conta...</p></main>;
  }

  if (!user) {
    return (
      <main className={styles.page}>
        <section className={styles.emptyState}>
          <User size={36} />
          <h1>O teu perfil</h1>
          <p>Entra com Google na barra superior para veres o teu perfil e guardares o histórico nesta conta.</p>
        </section>
      </main>
    );
  }

  const minutes = typeof progress?.timeOnSite === 'number'
    ? progress.timeOnSite
    : Number.parseInt(localStorage.getItem('timeOnSite') || '0', 10);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>CONTA DO JOGADOR</span>
          <h1>O teu perfil</h1>
        </div>
      </header>

      <section className={styles.profileCard} aria-label="Perfil Google">
        {user.photoURL
          ? <img className={styles.avatar} src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          : <div className={styles.avatarFallback}><User size={30} /></div>}
        <div className={styles.profileDetails}>
          <h2>{user.displayName || 'Jogador'}</h2>
          <p>{user.email}</p>
          <span>
            ID de jogador: <span translate="no">{progress?.playerId || localStorage.getItem('playerId') || 'A carregar...'}</span>
          </span>
        </div>
      </section>

      <section className={styles.timeCard} aria-label="Progresso guardado">
        <Clock3 size={22} />
        <div>
          <span>Tempo acumulado</span>
          <strong>{Math.floor(minutes / 60)}h {minutes % 60}min</strong>
        </div>
      </section>

      <section className={styles.leaderboardCard} aria-label="Participação no ranking">
        <div>
          <strong>Ranking de horas</strong>
          <p>
            Se participares, o teu nome, foto, ID de jogador e horas acumuladas ficam visíveis
            a jogadores com sessão iniciada. O e-mail e o histórico não são publicados.
          </p>
          <Link to="/ranking">Ver ranking</Link>
        </div>
        <label className={styles.leaderboardToggle}>
          <input
            type="checkbox"
            checked={leaderboardOptIn}
            onChange={handleLeaderboardPreferenceChange}
            disabled={savingLeaderboardPreference}
          />
          <span>{savingLeaderboardPreference ? 'A guardar...' : 'Participar'}</span>
        </label>
        {leaderboardError && <p className={styles.error} role="alert">{leaderboardError}</p>}
      </section>

      <FriendsPanel user={user} playerId={progress?.playerId || localStorage.getItem('playerId')} />

      <section className={styles.historySection}>
        <div className={styles.historyHeading}>
          <History size={21} />
          <h2>Histórico recente</h2>
          <span>Últimos 50 registos</span>
        </div>

        {loading && <p className={styles.message}>A carregar o histórico...</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {!loading && !error && history.length === 0 && (
          <p className={styles.message}>Ainda não há atividade. Os jogos que abrires e as recompensas que resgatares aparecerão aqui.</p>
        )}

        <ul className={styles.historyList}>
          {history.map((item) => {
            const isGame = item.type === 'game';
            const Icon = isGame ? Gamepad2 : Gift;
            const content = (
              <>
                <span className={styles.historyIcon}><Icon size={18} /></span>
                <span className={styles.historyContent}>
                  <strong>{item.title || (isGame ? 'Jogo aberto' : 'Recompensa resgatada')}</strong>
                  <small>{isGame ? 'Jogo aberto' : item.detail || 'Recompensa resgatada'}</small>
                </span>
                <time>{formatDate(item.createdAt)}</time>
              </>
            );

            return (
              <li key={item.id} className={styles.historyItem}>
                {isGame && item.referenceId
                  ? <Link to={`/produto/${encodeURIComponent(item.referenceId)}`} className={styles.historyLink}>{content}</Link>
                  : <div className={styles.historyEntry}>{content}</div>}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

export default Account;
