import { useCallback, useEffect, useState } from 'react';
import {
  acceptFriendRequest,
  blockPlayer,
  declineFriendRequest,
  loadSocialData,
  removeFriend,
  sendFriendRequest,
  unblockPlayer
} from '../playerSocial';
import styles from './FriendsPanel.module.css';

function getErrorMessage(error) {
  if (error.code === 'permission-denied') {
    return 'O Firestore bloqueou esta ação. Confirma as regras publicadas e verifica se não bloqueaste essa pessoa.';
  }
  return error.message || 'Não foi possível concluir a ação. Tenta novamente.';
}

function FriendsPanel({ user }) {
  const [playerId, setPlayerId] = useState('');
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [blockedPlayers, setBlockedPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const socialData = await loadSocialData(user);
      setFriends(socialData.friends);
      setRequests(socialData.incomingRequests);
      setBlockedPlayers(socialData.blocked);
    } catch (loadError) {
      console.error('Erro ao carregar amizades:', loadError);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const runAction = async (id, action, successMessage) => {
    setBusyId(id);
    setMessage('');
    setError('');
    try {
      await action();
      setMessage(successMessage);
      await refresh();
      return true;
    } catch (actionError) {
      console.error('Erro ao atualizar amizades:', actionError);
      setError(getErrorMessage(actionError));
      return false;
    } finally {
      setBusyId('');
    }
  };

  const handleSendRequest = async (event) => {
    event.preventDefault();
    const normalizedId = playerId.trim().toUpperCase();
    if (!normalizedId) return;
    const sent = await runAction(
      normalizedId,
      () => sendFriendRequest(normalizedId),
      'Pedido de amizade enviado.'
    );
    if (sent) setPlayerId('');
  };

  return (
    <section className={styles.panel} aria-labelledby="friends-heading">
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>COMUNIDADE</span>
          <h2 id="friends-heading">Amizades</h2>
        </div>
        <span className={styles.count}>{friends.length} amigos</span>
      </header>

      <p className={styles.description}>
        Envia pedidos pelo ID de jogador. Só mostrámos o nome e a foto do perfil; o e-mail nunca é partilhado.
      </p>

      <form className={styles.addForm} onSubmit={handleSendRequest}>
        <label htmlFor="friend-player-id">ID de jogador</label>
        <div className={styles.formRow}>
          <input
            id="friend-player-id"
            value={playerId}
            onChange={(event) => setPlayerId(event.target.value)}
            placeholder="Ex.: MORE-A1B2C3D"
            autoComplete="off"
            maxLength={32}
          />
          <button type="submit" disabled={!playerId.trim() || Boolean(busyId)}>
            {busyId === playerId.trim().toUpperCase() ? 'A enviar...' : 'Enviar pedido'}
          </button>
        </div>
      </form>

      {message && <p className={styles.success} role="status">{message}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading && <p className={styles.muted}>A carregar amizades...</p>}

      {!loading && requests.length > 0 && (
        <section className={styles.subsection} aria-labelledby="friend-requests-heading">
          <h3 id="friend-requests-heading">Pedidos recebidos</h3>
          <ul className={styles.list}>
            {requests.map((request) => (
              <li key={request.id} className={styles.item}>
                <div className={styles.identity}>
                  <span className={styles.avatarFallback}>M</span>
                  <span>
                    <strong>{request.fromPlayerId}</strong>
                    <small>Quer adicionar-te como amigo</small>
                  </span>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => runAction(request.id, () => acceptFriendRequest(request), 'Pedido aceite.')}
                  >
                    Aceitar
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    disabled={Boolean(busyId)}
                    onClick={() => runAction(request.id, () => declineFriendRequest(request), 'Pedido recusado.')}
                  >
                    Recusar
                  </button>
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={Boolean(busyId)}
                    onClick={() => runAction(
                      request.fromUid,
                      () => blockPlayer({ uid: request.fromUid, playerId: request.fromPlayerId }),
                      'Jogador bloqueado.'
                    )}
                  >
                    Bloquear
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!loading && (
        <section className={styles.subsection} aria-labelledby="friends-list-heading">
          <h3 id="friends-list-heading">A tua lista</h3>
          {friends.length === 0
            ? <p className={styles.muted}>Ainda não tens amigos. Partilha o teu ID para receber pedidos.</p>
            : (
              <ul className={styles.list}>
                {friends.map((friendship) => {
                  const friend = friendship.members?.find((member) => member.uid !== user.uid);
                  if (!friend) return null;
                  return (
                    <li key={friendship.id} className={styles.item}>
                      <div className={styles.identity}>
                        {friend.photoURL
                          ? <img className={styles.avatar} src={friend.photoURL} alt="" referrerPolicy="no-referrer" />
                          : <span className={styles.avatarFallback}>M</span>}
                        <span>
                          <strong>{friend.displayName || 'Jogador'}</strong>
                          <small>{friend.playerId}</small>
                        </span>
                      </div>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.secondaryButton}
                          disabled={Boolean(busyId)}
                          onClick={() => runAction(
                            friendship.id,
                            () => removeFriend(friend.uid),
                            'Amigo removido.'
                          )}
                        >
                          Remover
                        </button>
                        <button
                          type="button"
                          className={styles.textButton}
                          disabled={Boolean(busyId)}
                          onClick={() => runAction(
                            friend.uid,
                            () => blockPlayer(friend),
                            'Jogador bloqueado e removido da lista.'
                          )}
                        >
                          Bloquear
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </section>
      )}

      {!loading && blockedPlayers.length > 0 && (
        <section className={styles.subsection} aria-labelledby="blocked-heading">
          <h3 id="blocked-heading">Jogadores bloqueados</h3>
          <ul className={styles.list}>
            {blockedPlayers.map((blocked) => (
              <li key={blocked.uid} className={styles.item}>
                <div className={styles.identity}>
                  <span className={styles.avatarFallback}>M</span>
                  <span>
                    <strong>{blocked.playerId || 'Jogador'}</strong>
                    <small>Não pode enviar-te pedidos</small>
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={Boolean(busyId)}
                  onClick={() => runAction(
                    blocked.uid,
                    () => unblockPlayer(blocked.uid),
                    'Jogador desbloqueado.'
                  )}
                >
                  Desbloquear
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

export default FriendsPanel;
