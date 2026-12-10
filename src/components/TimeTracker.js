import React, { useEffect, useRef, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { toast } from 'react-toastify';
import { googleAuth } from '../firebase';
import { getOrCreatePlayerId, loadPlayerProgress, savePlayerProgress } from '../playerProgress';

function TimeTracker() {
  const [showAfkCheck, setShowAfkCheck] = useState(false);
  const [afkTimer, setAfkTimer] = useState(null);
  const [googleUser, setGoogleUser] = useState(null);
  const [accountReady, setAccountReady] = useState(false);
  const syncErrorShown = useRef(false);

  useEffect(() => {
    return onAuthStateChanged(googleAuth, (user) => {
      setGoogleUser(user);
      setAccountReady(false);
    }, (error) => {
      console.error("Erro ao verificar a conta do jogador:", error);
      toast.error("Não foi possível verificar a conta Google.");
      setAccountReady(true);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeProgress = async () => {
      try {
        if (googleUser) {
          await loadPlayerProgress(googleUser);
        } else {
          getOrCreatePlayerId();
        }
      } catch (error) {
        console.error("Erro ao carregar progresso da conta:", error);
        if (googleUser) {
          toast.error("Não foi possível carregar o progresso da conta. Verifica a configuração do Firestore.");
          syncErrorShown.current = true;
        }
        getOrCreatePlayerId();
      } finally {
        if (!cancelled) setAccountReady(true);
      }
    };

    initializeProgress();
    return () => {
      cancelled = true;
    };
  }, [googleUser]);

  useEffect(() => {
    if (!accountReady) return undefined;

    const saveTime = async () => {
      if (document.hidden) return;

      const playerId = getOrCreatePlayerId();
      const localMinutes = parseInt(localStorage.getItem('timeOnSite') || '0', 10);
      const newMinutes = localMinutes + 1;

      try {
        await savePlayerProgress(playerId, newMinutes);

        if (!googleUser) {
          const userRef = doc(db, 'playerAccounts', playerId);
          const userDoc = await getDoc(userRef);
          if (userDoc.exists()) {
            await updateDoc(userRef, { timeOnSite: newMinutes, lastActive: new Date() });
          } else {
            await setDoc(userRef, {
              playerId,
              timeOnSite: newMinutes,
              createdAt: new Date(),
              lastActive: new Date()
            });
          }
        }
        syncErrorShown.current = false;
      } catch (error) {
        console.error("Erro ao sincronizar tempo:", error);
        if (!syncErrorShown.current) {
          toast.error("Não foi possível guardar o progresso na nuvem. O tempo continua guardado neste dispositivo.");
          syncErrorShown.current = true;
        }
      }

      if (newMinutes % 20 === 0) setShowAfkCheck(true);
    };

    const interval = setInterval(() => {
      if (!showAfkCheck) saveTime();
    }, 60000);

    return () => clearInterval(interval);
  }, [accountReady, googleUser, showAfkCheck]);

  const handleStillHere = () => {
    setShowAfkCheck(false);
  };

  if (!showAfkCheck) return null;

  return (
    <div style={afkModalStyle}>
      <div style={afkBoxStyle}>
        <h3>Verificação de Atividade</h3>
        <p>Ainda estás aí a jogar? Clique no botão abaixo para continuar a ganhar horas!</p>
        <button onClick={handleStillHere} style={afkButtonStyle}>ESTOU AQUI!</button>
      </div>
    </div>
  );
}

const afkModalStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  background: 'rgba(0,0,0,0.9)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: 9999,
  backdropFilter: 'blur(10px)'
};

const afkBoxStyle = {
  background: 'var(--surface)',
  padding: '2rem',
  borderRadius: '15px',
  textAlign: 'center',
  border: '2px solid #6842ff',
  maxWidth: '300px',
  color: 'var(--text-primary)'
};

const afkButtonStyle = {
  background: '#6842ff',
  color: 'white',
  border: 'none',
  padding: '1rem 2rem',
  borderRadius: '8px',
  fontWeight: 'bold',
  cursor: 'pointer',
  marginTop: '1rem',
  width: '100%'
};

export default TimeTracker;
