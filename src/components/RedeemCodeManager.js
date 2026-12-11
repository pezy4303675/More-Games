import React, { useState, useEffect, useCallback } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Trash2 } from 'lucide-react';

function RedeemCodeManager() {
  const [codes, setCodes] = useState([]);
  const [newCode, setNewCode] = useState('');
  const [reward, setReward] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [maxRedemptions, setMaxRedemptions] = useState('1');

  const fetchCodes = useCallback(async () => {
    const codesSnapshot = await getDocs(collection(db, 'redeemCodes'));
    setCodes(codesSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
  }, []);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const generateCode = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    setNewCode(code);
  };

  const handleAddCode = async () => {
    const redemptionLimit = parseInt(maxRedemptions, 10);
    if (newCode && reward && Number.isInteger(redemptionLimit) && redemptionLimit > 0) {
      await addDoc(collection(db, 'redeemCodes'), { 
        code: newCode, 
        reward, 
        used: false,
        redemptionCount: 0,
        maxRedemptions: redemptionLimit,
        redeemedBy: [],
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        createdAt: new Date()
      });
      fetchCodes();
      setNewCode('');
      setReward('');
      setExpiryDate('');
      setMaxRedemptions('1');
      alert('Código adicionado com sucesso!');
    }
  };

  const isActiveCode = (code) => {
    const limit = parseInt(code.maxRedemptions, 10);
    const count = parseInt(code.redemptionCount, 10) || 0;
    return !code.used && (!Number.isInteger(limit) || limit <= 0 || count < limit);
  };

  const handleDeleteCode = async (id) => {
    if (window.confirm('Tem certeza que deseja apagar este código?')) {
      await deleteDoc(doc(db, 'redeemCodes', id));
      setCodes(codes.filter(c => c.id !== id));
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div style={{ background: 'var(--surface-raised)', border: '1px solid var(--line)', padding: '1.5rem', borderRadius: '10px' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Gerar Novo Código Promocional</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>Crie códigos que dão tempo de site para os usuários.</p>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <input 
            type="text" 
            value={reward} 
            onChange={(e) => setReward(e.target.value)} 
            placeholder="Recompensa (ex: 2 para 2 horas)" 
            style={inputStyle}
          />
          <input
            type="number"
            min="1"
            step="1"
            value={maxRedemptions}
            onChange={(e) => setMaxRedemptions(e.target.value)}
            placeholder="Limite de resgates"
            style={inputStyle}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Expiração (Opcional):</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} style={inputStyle} />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
            <input type="text" value={newCode} readOnly placeholder="Clique em gerar..." style={{ ...inputStyle, flex: 1 }} />
            <button onClick={generateCode} style={{ ...buttonStyle, background: '#444' }}>GERAR</button>
          </div>
          <button onClick={handleAddCode} style={{ ...buttonStyle, gridColumn: '1 / -1' }}>ADICIONAR CÓDIGO AO SISTEMA</button>
        </div>
      </div>

      <div style={{ background: 'var(--surface-raised)', border: '1px solid var(--line)', padding: '1.5rem', borderRadius: '10px' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Códigos Ativos</h2>
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {codes.filter(isActiveCode).length === 0 && <p style={{ color: 'var(--text-muted)' }}>Nenhum código ativo encontrado.</p>}
          {codes.filter(isActiveCode).map(c => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--line)', padding: '0.8rem', borderRadius: '5px' }}>
              <div>
                <span style={{ fontWeight: 'bold', color: '#6842ff', marginRight: '1rem' }}>{c.code}</span>
                <span style={{ fontSize: '0.9rem', marginRight: '1rem' }}>{c.reward} horas</span>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  {parseInt(c.redemptionCount, 10) || 0}/{parseInt(c.maxRedemptions, 10) || 1} resgatados
                </span>
              </div>
              <button 
                onClick={() => handleDeleteCode(c.id)}
                style={{ background: 'none', border: 'none', color: '#ff4444', cursor: 'pointer', padding: '0.5rem' }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: '0.8rem',
  borderRadius: '8px',
  border: '1px solid var(--line)',
  background: 'var(--surface)',
  color: 'var(--text-primary)',
  outline: 'none',
  fontSize: '0.9rem'
};

const buttonStyle = {
  padding: '0.8rem 1.2rem',
  background: '#6842ff',
  color: 'white',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  fontWeight: 'bold',
  fontSize: '0.8rem'
};

export default RedeemCodeManager;
