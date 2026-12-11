import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, addDoc, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { BarChart3, Edit, Eye, Gift, Gamepad2, Heart, LogOut, Plus, Save, Ticket, Trash2, X } from 'lucide-react';

import AddRewardForm from '../components/AddRewardForm';

import RedeemCodeManager from '../components/RedeemCodeManager';

const parseGameTags = (tags) => {
  const values = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',') : [];
  return values.map(tag => typeof tag === 'string' ? tag.trim() : '').filter(Boolean);
};

const getGameTagsInputValue = (tags) => {
  if (Array.isArray(tags)) return tags.filter(tag => typeof tag === 'string').join(', ');
  return typeof tags === 'string' ? tags : '';
};

function Dashboard() {
  const [activeTab, setActiveTab] = useState('games');
  
  // Games State
  const [newGame, setNewGame] = useState({
    nome: '',
    image: '',
    descricao: '',
    creditos: '',
    tags: [],
    tecnologia: '',
    plataforma: '',
    lancado: '',
    link: ''
  });
  const [games, setGames] = useState([]);
  const [editingGame, setEditingGame] = useState(null);
  const [analyticsGames, setAnalyticsGames] = useState([]);

  // Rewards State
  const [rewards, setRewards] = useState([]);
  const [editingReward, setEditingReward] = useState(null);

  const navigate = useNavigate();

  // Authentication Check
  useEffect(() => {
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [navigate]);

  // Fetch Data based on active tab
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (activeTab === 'games') {
          const querySnapshot = await getDocs(collection(db, 'games'));
          const gamesData = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setGames(gamesData);
        } else if (activeTab === 'analytics') {
          const querySnapshot = await getDocs(collection(db, 'games'));
          const gamesData = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setAnalyticsGames(gamesData);
        } else if (activeTab === 'rewards') {
          const querySnapshot = await getDocs(collection(db, 'rewards'));
          const rewardsData = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setRewards(rewardsData);
        }
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
      }
    };
    fetchData();
  }, [db, activeTab]);

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    navigate('/login');
  };

  // Games Handlers
  const handleGameInputChange = (e) => {
    const { name, value } = e.target;
    if (editingGame) {
        setEditingGame(prev => ({ ...prev, [name]: value }));
    } else {
        setNewGame(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleGameSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingGame) {
          const normalizedGame = { ...editingGame, tags: parseGameTags(editingGame.tags) };
          const gameRef = doc(db, 'games', normalizedGame.id);
          const { id, ...gameData } = normalizedGame;
          await updateDoc(gameRef, gameData);
          setGames(prev => prev.map(g => g.id === id ? normalizedGame : g));
          setEditingGame(null);
          toast.success('Jogo atualizado com sucesso!');
      } else {
          const gameData = {
            ...newGame,
            tags: parseGameTags(newGame.tags),
            createdAt: new Date()
          };
          const docRef = await addDoc(collection(db, 'games'), gameData);
          setGames(prev => [...prev, { ...gameData, id: docRef.id }]);
          setNewGame({
            nome: '',
            image: '',
            descricao: '',
            creditos: '',
            tags: [],
            tecnologia: '',
            plataforma: '',
            lancado: '',
            link: ''
          });
          toast.success('Jogo adicionado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao salvar jogo:', error);
      toast.error('Erro ao salvar jogo.');
    }
  };

  const handleGameDelete = async (gameId) => {
    if (window.confirm('Tem certeza que deseja excluir este jogo?')) {
      try {
        await deleteDoc(doc(db, 'games', gameId));
        setGames(prev => prev.filter(game => game.id !== gameId));
        toast.success('Jogo excluído com sucesso!');
      } catch (error) {
        console.error('Erro ao excluir jogo:', error);
        toast.error('Erro ao excluir jogo.');
      }
    }
  };

  const startEditGame = (game) => {
      setEditingGame(game);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditGame = () => {
      setEditingGame(null);
  };

  // Rewards Handlers
  const handleRewardDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir esta recompensa?')) {
      try {
        await deleteDoc(doc(db, 'rewards', id));
        setRewards(prev => prev.filter(r => r.id !== id));
        toast.success('Recompensa excluída com sucesso!');
      } catch (error) {
        console.error('Erro ao excluir:', error);
        toast.error('Erro ao excluir recompensa.');
      }
    }
  };

  const startEditReward = (reward) => {
    setEditingReward(reward);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onRewardFinish = () => {
    setEditingReward(null);
    // Refresh rewards list
    const fetchRewards = async () => {
      const querySnapshot = await getDocs(collection(db, 'rewards'));
      setRewards(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchRewards();
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-kicker">MORE GAMES · ADMINISTRAÇÃO</span>
          <h1>Dashboard</h1>
          <p>Gere os conteúdos e acompanha o desempenho do portal.</p>
        </div>
        <button className="dashboard-logout" onClick={handleLogout}>
          <LogOut size={18} /> Sair
        </button>
      </header>

      <nav className="dashboard-tabs" aria-label="Secções do painel">
        <button 
          onClick={() => { setActiveTab('games'); setEditingGame(null); }}
          className={`dashboard-tab${activeTab === 'games' ? ' is-active' : ''}`}
          aria-pressed={activeTab === 'games'}
        >
          <Gamepad2 size={17} /> Gerenciar Jogos
        </button>
        <button 
          onClick={() => { setActiveTab('analytics'); }}
          className={`dashboard-tab${activeTab === 'analytics' ? ' is-active' : ''}`}
          aria-pressed={activeTab === 'analytics'}
        >
          <BarChart3 size={17} /> Análises
        </button>
        <button 
          onClick={() => { setActiveTab('rewards'); }}
          className={`dashboard-tab${activeTab === 'rewards' ? ' is-active' : ''}`}
          aria-pressed={activeTab === 'rewards'}
        >
          <Gift size={17} /> Gerenciar Recompensas
        </button>
        <button 
          onClick={() => { setActiveTab('redeemCodes'); }}
          className={`dashboard-tab${activeTab === 'redeemCodes' ? ' is-active' : ''}`}
          aria-pressed={activeTab === 'redeemCodes'}
        >
          <Ticket size={17} /> Códigos de Resgate
        </button>
      </nav>

      <section className="dashboard-content">
        {activeTab === 'games' ? (
          <div>
            <div style={{ marginBottom: '3rem' }}>
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    {editingGame ? <><Edit size={24} color="#6842ff" /> Editar Jogo</> : <><Plus size={24} color="#6842ff" /> Adicionar Novo Jogo</>}
                </h2>
                <form onSubmit={handleGameSubmit} style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
                    <input name="nome" value={editingGame ? editingGame.nome : newGame.nome} onChange={handleGameInputChange} placeholder="Nome do Jogo" required style={inputStyle} />
                    <input name="image" value={editingGame ? editingGame.image : newGame.image} onChange={handleGameInputChange} placeholder="URL da Imagem" required style={inputStyle} />
                    <input name="creditos" value={editingGame ? (editingGame.creditos || editingGame.author || '') : newGame.creditos} onChange={handleGameInputChange} placeholder="Autor/Créditos" style={inputStyle} />
                    <input
                      name="tags"
                      value={getGameTagsInputValue(editingGame ? editingGame.tags : newGame.tags)}
                      onChange={handleGameInputChange}
                      placeholder="Tags (separadas por vírgula)"
                      aria-label="Tags do jogo, separadas por vírgula"
                      style={inputStyle}
                    />
                    <input name="tecnologia" value={editingGame ? editingGame.tecnologia : newGame.tecnologia} onChange={handleGameInputChange} placeholder="Tecnologia" style={inputStyle} />
                    <input name="plataforma" value={editingGame ? editingGame.plataforma : newGame.plataforma} onChange={handleGameInputChange} placeholder="Plataforma" style={inputStyle} />
                    <input name="lancado" value={editingGame ? editingGame.lancado : newGame.lancado} onChange={handleGameInputChange} placeholder="Data de Lançamento" style={inputStyle} />
                    <input name="link" value={editingGame ? editingGame.link : newGame.link} onChange={handleGameInputChange} placeholder="Link do Jogo" style={inputStyle} />
                    <textarea name="descricao" value={editingGame ? editingGame.descricao : newGame.descricao} onChange={handleGameInputChange} placeholder="Descrição" required style={{...inputStyle, minHeight: '100px', gridColumn: '1 / -1'}} />
                    
                    <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" style={{...buttonStyle, flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}>
                            <Save size={18} /> {editingGame ? 'Atualizar Jogo' : 'Adicionar Jogo'}
                        </button>
                        {editingGame && (
                            <button type="button" onClick={cancelEditGame} style={{...buttonStyle, background: '#555', flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}>
                                <X size={18} /> Cancelar
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <h2 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--line)', paddingBottom: '0.5rem' }}>Jogos Cadastrados ({games.length})</h2>
            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {games.map(game => {
                const tags = parseGameTags(game.tags);
                return (
                  <div key={game.id} style={cardStyle}>
                    <img src={game.image} alt={game.nome} style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: '10px 10px 0 0' }} />
                    <div style={{ padding: '1rem' }}>
                      <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem' }}>{game.nome}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{game.descricao}</p>
                      {tags.length > 0 && (
                        <div className="dashboard-game-tags" aria-label={`Tags de ${game.nome}`}>
                          {tags.map((tag, index) => <span key={`${tag}-${index}`}>{tag}</span>)}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => startEditGame(game)} style={{...actionButtonStyle, background: '#4CAF50'}}>
                              <Edit size={16} /> Editar
                          </button>
                          <button onClick={() => handleGameDelete(game.id)} style={{...actionButtonStyle, background: '#ff4444'}}>
                              <Trash2 size={16} /> Excluir
                          </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <div className="analytics-panel">
            <div className="analytics-heading">
              <div>
                <span className="dashboard-kicker">DESEMPENHO</span>
                <h2>Painel de análises</h2>
                <p>Resumo do envolvimento com os jogos publicados.</p>
              </div>
            </div>
            <div className="analytics-summary">
              <div className="analytics-metric-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Eye size={20} />
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Visualizações</div>
                    <div className="analytics-metric-value">
                      {analyticsGames.reduce((sum, g) => sum + (typeof g.views === 'number' ? g.views : 0), 0)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="analytics-metric-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Heart size={20} />
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Curtidas</div>
                    <div className="analytics-metric-value">
                      {analyticsGames.reduce((sum, g) => sum + (typeof g.likes === 'number' ? g.likes : 0), 0)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="analytics-metric-card">
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Jogos</div>
                  <div className="analytics-metric-value">{analyticsGames.length}</div>
                </div>
              </div>
            </div>

            <div className="analytics-rankings">
              <div className="analytics-rank-card">
                <div className="analytics-rank-heading">
                  <Eye size={18} /> Mais vistos
                </div>
                <div style={{ padding: '0.5rem 1rem' }}>
                  {analyticsGames
                    .slice()
                    .sort((a, b) => (b.views || 0) - (a.views || 0))
                    .slice(0, 5)
                    .map((g) => (
                      <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60%' }}>{g.nome}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Eye size={16} /> {typeof g.views === 'number' ? g.views : 0}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
              <div className="analytics-rank-card">
                <div className="analytics-rank-heading">
                  <Heart size={18} /> Mais curtidos
                </div>
                <div style={{ padding: '0.5rem 1rem' }}>
                  {analyticsGames
                    .slice()
                    .sort((a, b) => (b.likes || 0) - (a.likes || 0))
                    .slice(0, 5)
                    .map((g) => (
                      <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60%' }}>{g.nome}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Heart size={16} /> {typeof g.likes === 'number' ? g.likes : 0}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'rewards' ? (
          <div>
            <div style={{ marginBottom: '3rem' }}>
              <AddRewardForm rewardToEdit={editingReward} onFinish={onRewardFinish} />
            </div>

            <h2 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--line)', paddingBottom: '0.5rem' }}>Recompensas Cadastradas ({rewards.length})</h2>
            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {rewards.map(reward => (
                <div key={reward.id} style={cardStyle}>
                  <img src={reward.image} alt={reward.title} style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: '10px 10px 0 0' }} />
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem' }}>{reward.title}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{reward.value}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <span>Custo: {reward.requiredHours}h</span>
                      <span>Estoque: {reward.availableCount}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => startEditReward(reward)} style={{...actionButtonStyle, background: '#4CAF50'}}>
                            <Edit size={16} /> Editar
                        </button>
                        <button onClick={() => handleRewardDelete(reward.id)} style={{...actionButtonStyle, background: '#ff4444'}}>
                            <Trash2 size={16} /> Excluir
                        </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'redeemCodes' ? (
          <div>
            <h2 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--line)', paddingBottom: '0.5rem' }}>Gerenciar Códigos de Resgate</h2>
            <RedeemCodeManager />
          </div>
        ) : null}
      </section>
    </div>
  );
}

const inputStyle = {
  padding: '1rem',
  borderRadius: '8px',
  border: '1px solid var(--line)',
  background: 'var(--surface)',
  color: 'var(--text-primary)',
  width: '100%',
  fontSize: '1rem',
  transition: 'border-color 0.3s',
  outline: 'none'
};

const buttonStyle = {
  padding: '0.8rem 1.5rem',
  background: '#6842ff',
  color: 'white',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  fontWeight: '600',
  transition: 'transform 0.2s, background 0.2s'
};

const cardStyle = {
  background: 'var(--surface)',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  boxShadow: '0 8px 24px rgba(46,58,91,0.08)',
  overflow: 'hidden',
  transition: 'transform 0.2s',
  display: 'flex',
  flexDirection: 'column'
};

const actionButtonStyle = {
  padding: '0.5rem',
  color: 'white',
  border: 'none',
  borderRadius: '5px',
  cursor: 'pointer',
  flex: 1,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '0.3rem',
  fontSize: '0.9rem',
  fontWeight: '500'
};

export default Dashboard;
