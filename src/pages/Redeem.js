import React, { useState } from 'react';
import { collection, query, where, getDocs, runTransaction, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { getOrCreatePlayerId, recordPlayerHistory, savePlayerProgress } from '../playerProgress';

function Redeem() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRedeem = async () => {
    if (!code) return;
    setLoading(true);
    setMessage('');

    try {
      const codesRef = collection(db, 'redeemCodes');
      const q = query(codesRef, where('code', '==', code.toUpperCase()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setMessage('Código inválido.');
        setLoading(false);
        return;
      }

      const codeDoc = querySnapshot.docs[0];

      let reservedCodeData;
      const playerId = getOrCreatePlayerId();
      try {
        reservedCodeData = await runTransaction(db, async (transaction) => {
          const codeRef = doc(db, 'redeemCodes', codeDoc.id);
          const latestSnapshot = await transaction.get(codeRef);
          if (!latestSnapshot.exists()) throw new Error('INVALID');

          const latest = latestSnapshot.data();
          const maxRedemptions = parseInt(latest.maxRedemptions, 10) || 1;
          const redemptionCount = parseInt(latest.redemptionCount, 10) || 0;

          if (latest.used === true || redemptionCount >= maxRedemptions) {
            throw new Error('FULL');
          }

          if (latest.expiryDate) {
            const expiry = latest.expiryDate.seconds
              ? new Date(latest.expiryDate.seconds * 1000)
              : new Date(latest.expiryDate);
            if (expiry < new Date()) throw new Error('EXPIRED');
          }

          const redeemedBy = Array.isArray(latest.redeemedBy) ? latest.redeemedBy : [];
          if (redeemedBy.includes(playerId)) throw new Error('ALREADY_REDEEMED');

          const nextCount = redemptionCount + 1;
          transaction.update(codeRef, {
            redemptionCount: nextCount,
            redeemedBy: [...redeemedBy, playerId],
            used: nextCount >= maxRedemptions,
            usedAt: nextCount >= maxRedemptions ? new Date() : latest.usedAt || null,
            lastRedeemedAt: new Date()
          });

          return latest;
        });
      } catch (transactionError) {
        if (transactionError.message === 'FULL') {
          setMessage('Este código atingiu o limite de resgates.');
        } else if (transactionError.message === 'EXPIRED') {
          setMessage('Este código já expirou.');
        } else if (transactionError.message === 'ALREADY_REDEEMED') {
          setMessage('Você já resgatou este código.');
        } else {
          setMessage('Código inválido.');
        }
        setLoading(false);
        return;
      }

      const codeData = reservedCodeData;

      // Se a recompensa for um número, tratamos como HORAS
      const rewardValue = parseFloat(codeData.reward);
      const isTimeReward = !isNaN(rewardValue);
      let progressSyncFailed = false;
      let historySyncFailed = false;

      if (isTimeReward) {
        const rewardMinutes = rewardValue * 60;
        const currentLocalTime = parseInt(localStorage.getItem('timeOnSite') || '0', 10);
        const newLocalTime = currentLocalTime + rewardMinutes;
        
        localStorage.setItem('timeOnSite', newLocalTime);
        try {
          await savePlayerProgress(playerId, newLocalTime);
        } catch (syncError) {
          console.error('Erro ao sincronizar o tempo resgatado:', syncError);
          progressSyncFailed = true;
        }
      } else {
        setMessage(`Sucesso! Você resgatou: ${codeData.reward}`);
      }

      try {
        await recordPlayerHistory({
          type: 'reward',
          title: 'Código resgatado',
          detail: isTimeReward ? `${rewardValue} horas adicionadas` : String(codeData.reward)
        });
      } catch (historyError) {
        console.error('Erro ao guardar o código no histórico:', historyError);
        historySyncFailed = true;
      }

      if (isTimeReward) {
        setMessage(progressSyncFailed
          ? `Código resgatado. Você ganhou ${rewardValue} horas neste dispositivo, mas não foi possível sincronizar com a conta.`
          : `Sucesso! Você ganhou ${rewardValue} horas de tempo no site.${historySyncFailed ? ' O histórico não sincronizou.' : ''}`);
      } else if (historySyncFailed) {
        setMessage(`Código resgatado: ${codeData.reward}. O histórico não sincronizou.`);
      }
      setCode('');
    } catch (error) {
      console.error("Erro ao resgatar:", error);
      setMessage('Erro ao processar o resgate. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <h1>Resgatar Código</h1>
      <p>Insira um código promocional para ganhar horas ou outras recompensas.</p>
      
      <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <input 
          type="text" 
          value={code} 
          onChange={(e) => setCode(e.target.value)} 
          placeholder="INSIRA O CÓDIGO AQUI"
          style={{
            padding: '1rem',
            fontSize: '1.2rem',
            textAlign: 'center',
            borderRadius: '10px',
            border: '2px solid #6842ff',
            background: 'var(--surface)',
            color: 'var(--text-primary)',
            textTransform: 'uppercase'
          }}
        />
        <button 
          onClick={handleRedeem} 
          disabled={loading || !code}
          style={{
            padding: '1rem',
            fontSize: '1.1rem',
            borderRadius: '10px',
            border: 'none',
            background: loading || !code ? '#9aa2b2' : '#6842ff',
            color: 'white',
            cursor: loading || !code ? 'not-allowed' : 'pointer',
            fontWeight: 'bold'
          }}
        >
          {loading ? 'Processando...' : 'RESGATAR AGORA'}
        </button>
      </div>
      
      {message && (
        <div style={{ 
          marginTop: '2rem', 
          padding: '1rem', 
          borderRadius: '10px', 
          background: message.includes('Sucesso') ? 'rgba(76, 175, 80, 0.2)' : 'rgba(244, 67, 54, 0.2)',
          border: `1px solid ${message.includes('Sucesso') ? '#4CAF50' : '#f44336'}`,
          color: message.includes('Sucesso') ? '#4CAF50' : '#f44336'
        }}>
          {message}
        </div>
      )}
    </div>
  );
}

export default Redeem;
