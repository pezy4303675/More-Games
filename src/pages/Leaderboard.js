import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { Trophy, User } from 'lucide-react';
import { googleAuth, progressDb } from '../firebase';
import styles from './Leaderboard.module.css';

function formatPlayTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}min`;
}

function Leaderboard() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => onAuthStateChanged(googleAuth, (currentUser) => {
    setUser(currentUser);
    setAuthReady(true);
  }, (authError) => {
    console.error('Erro ao verificar a conta para o ranking:', authError);
    setError('Não foi possível verificar a sessão. Atualiza a página e tenta novamente.');
    setAuthReady(true);
  }), []);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');

    const loadLeaderboard = async () => {
      try {
        const participantsQuery = query(
          collection(progressDb, 'publicProfiles'),
          where('leaderboardOptIn', '==', true)
        );
        const snapshot = await getDocs(participantsQuery);
        const rankedPlayers = snapshot.docs
          .map((playerDoc) => ({ id: playerDoc.id, ...playerDoc.data() }))
          .filter((player) => Number.isFinite(player.timeOnSite))
          .sort((first, second) => (
            second.timeOnSite - first.timeOnSite
            || (first.displayName || '').localeCompare(second.displayName || '')
          ));

        if (!cancelled) setPlayers(rankedPlayers);
      } catch (loadError) {
        console.error('Erro ao carregar o ranking:', loadError);
        if (!cancelled) {
          setError(loadError.code === 'permission-denied'
            ? 'O Firestore bloqueou o ranking. Publica as regras atualizadas para publicProfiles.'
            : 'Não foi possível carregar o ranking. Tenta novamente mais tarde.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLeaderboard();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!authReady) {
    return <main className={styles.page}><p>A verificar a sessão...</p></main>;
  }

  if (!user) {
    return (
      <main className={styles.page}>
        <section className={styles.emptyState}>
          <Trophy size={36} />
          <h1>Ranking de horas</h1>
          <p>Inicia sessão com Google para ver o ranking. A tua participação é opcional e vem desligada por padrão.</p>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>COMUNIDADE</span>
          <h1><Trophy size={28} /> Ranking de horas</h1>
          <p>Jogadores que escolheram participar. Só utilizadores com sessão iniciada podem ver esta lista.</p>
        </div>
      </header>

      <p className={styles.privacyNote}>
        Só são mostrados nome, foto, ID de jogador e horas acumuladas. O e-mail e o histórico são privados.
        <Link to="/conta"> Gerir a minha participação</Link>
      </p>

      {loading && <p className={styles.message}>A carregar o ranking...</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!loading && !error && players.length === 0 && (
        <section className={styles.emptyState}>
          <Trophy size={32} />
          <h2>Ainda não há participantes</h2>
          <p>Podes ser o primeiro a aparecer no ranking.</p>
          <Link className={styles.actionLink} to="/conta">Ativar participação</Link>
        </section>
      )}

      {!loading && !error && players.length > 0 && (
        <ol className={styles.list}>
          {players.map((player, index) => (
            <li className={styles.item} key={player.id}>
              <span className={styles.position}>{index + 1}</span>
              {player.photoURL
                ? <img className={styles.avatar} src={player.photoURL} alt="" referrerPolicy="no-referrer" />
                : <span className={styles.avatarFallback}><User size={20} /></span>}
              <span className={styles.identity}>
                <strong>
                  {player.displayName || 'Jogador'}
                  {player.uid === user.uid && <small> Tu</small>}
                </strong>
                <small translate="no">{player.playerId}</small>
              </span>
              <strong className={styles.time}>{formatPlayTime(player.timeOnSite)}</strong>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}

export default Leaderboard;
