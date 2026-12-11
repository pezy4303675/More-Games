import { Link, useParams } from "react-router-dom";
import { doc, getDoc, updateDoc, increment, collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, googleAuth } from '../firebase';
import { useState, useEffect, useRef } from 'react';
import { Check, Copy, ExternalLink, Eye, Heart, Mail, Share2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import logo from '../imgs/logo.png';
import styles from './Produto.module.css';
import { recordPlayerHistory } from '../playerProgress';

export default function Produto() {
    const { id } = useParams();
    const [produto, setProduto] = useState(null);
    const [loading, setLoading] = useState(true);
    const [likes, setLikes] = useState(0);
    const [views, setViews] = useState(0);
    const [liked, setLiked] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [avgRating, setAvgRating] = useState(0);
    const [ratingCount, setRatingCount] = useState(0);
    const [ratingSum, setRatingSum] = useState(0);
    const [userRating, setUserRating] = useState(0);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [showShareDialog, setShowShareDialog] = useState(false);
    const [shareStatus, setShareStatus] = useState('');
    const [googleUser, setGoogleUser] = useState(null);
    const frameContainerRef = useRef(null);
    const adContainerRef = useRef(null);

    useEffect(() => onAuthStateChanged(googleAuth, setGoogleUser, (error) => {
        console.error('Erro ao verificar a conta para o histórico:', error);
    }), []);

    useEffect(() => {
        if (!produto || !googleUser) return;

        recordPlayerHistory({
            documentId: `game_${encodeURIComponent(String(produto.id))}`,
            type: 'game',
            referenceId: String(produto.id),
            title: produto.nome
        }).catch((error) => {
            console.error('Erro ao guardar o jogo no histórico:', error);
            toast.error('Não foi possível guardar este jogo no histórico.');
        });
    }, [googleUser, produto]);

    useEffect(() => {
        if (loading || !produto) return;

        const adContainer = adContainerRef.current;
        if (!adContainer) return;

        window.atOptions = {
            key: '0a5847499a79d7c114e2ef48c5673edf',
            format: 'iframe',
            height: 250,
            width: 300,
            params: {}
        };

        const script = document.createElement('script');
        script.async = true;
        script.setAttribute('data-cfasync', 'false');
        script.src = 'https://bauval.org/22/0a5847499a79d7c114e2ef48c5673edf';
        adContainer.appendChild(script);

        return () => script.remove();
    }, [loading, produto]);

    useEffect(() => {
        const handleFsChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFsChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFsChange);
        };
    }, []);

    useEffect(() => {
        if (!showShareDialog) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setShowShareDialog(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [showShareDialog]);

    useEffect(() => {
        const fetchProduto = async () => {
            try {
                const docRef = doc(db, 'games', id);
                const docSnap = await getDoc(docRef);
                
                if (docSnap.exists()) {
                    const data = { id: docSnap.id, ...docSnap.data() };
                    setProduto(data);
                    setLikes(typeof data.likes === 'number' ? data.likes : 0);
                    setViews(typeof data.views === 'number' ? data.views : 0);
                    setLiked(localStorage.getItem(`liked_game_${docSnap.id}`) === '1');
                    const rSum = typeof data.ratingSum === 'number' ? data.ratingSum : 0;
                    const rCount = typeof data.ratingCount === 'number' ? data.ratingCount : 0;
                    setRatingSum(rSum);
                    setRatingCount(rCount);
                    setAvgRating(rCount > 0 ? (rSum / rCount) : 0);
                    const storedRating = parseInt(localStorage.getItem(`rated_game_${docSnap.id}`) || '0', 10);
                    setUserRating(storedRating);
                    const viewedKey = `viewed_game_${docSnap.id}`;
                    const sessionKey = `viewed_session_${docSnap.id}`;
                    const lastViewed = parseInt(localStorage.getItem(viewedKey) || '0', 10);
                    const sessionMarked = sessionStorage.getItem(sessionKey) === '1';
                    const now = Date.now();
                    const dayMs = 24 * 60 * 60 * 1000;
                    if (!sessionMarked && (!lastViewed || now - lastViewed >= dayMs)) {
                        // Marca imediatamente para evitar execução duplicada em StrictMode
                        sessionStorage.setItem(sessionKey, '1');
                        localStorage.setItem(viewedKey, String(now));
                        try {
                            await updateDoc(docRef, { views: increment(1) });
                            setViews(prev => prev + 1);
                        } catch (err) {
                            console.error('Erro ao incrementar views:', err);
                            // Em caso de erro, limpa as marcas
                            sessionStorage.removeItem(sessionKey);
                            localStorage.removeItem(viewedKey);
                        }
                    }
                    try {
                        const cRef = collection(db, 'games', docSnap.id, 'comments');
                        const qRef = query(cRef, orderBy('createdAt', 'desc'));
                        const cSnap = await getDocs(qRef);
                        const list = cSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                        setComments(list);
                    } catch (e) {
                        console.error('Erro ao carregar comentários:', e);
                    }
                }
                setLoading(false);
            } catch (error) {
                console.error('Erro ao carregar o jogo:', error);
                setLoading(false);
            }
        };
        
        fetchProduto();
    }, [id]);

    useEffect(() => {
        if (produto?.nome) document.title = `More Games | ${produto.nome}`;
    }, [produto?.nome]);

    const handleLike = async (e) => {
        e.preventDefault();
        if (!produto) return;
        try {
            const change = liked ? -1 : 1;
            setLiked(!liked);
            setLikes(prev => Math.max(0, prev + change));
            localStorage.setItem(`liked_game_${produto.id}`, !liked ? '1' : '0');
            const docRef = doc(db, 'games', produto.id);
            await updateDoc(docRef, { likes: increment(change) });
        } catch (err) {
            setLiked(liked);
            setLikes(prev => prev);
            console.error('Erro ao atualizar curtidas:', err);
        }
    };
    
    const handleRate = async (stars) => {
        if (!produto) return;
        try {
            const docRef = doc(db, 'games', produto.id);
            const prev = parseInt(localStorage.getItem(`rated_game_${produto.id}`) || '0', 10);
            if (!prev) {
                await updateDoc(docRef, { ratingSum: increment(stars), ratingCount: increment(1) });
                setRatingSum(s => s + stars);
                setRatingCount(c => c + 1);
                setAvgRating(() => {
                    const newSum = ratingSum + stars;
                    const newCount = ratingCount + 1;
                    return newCount > 0 ? (newSum / newCount) : 0;
                });
            } else {
                const diff = stars - prev;
                await updateDoc(docRef, { ratingSum: increment(diff) });
                setRatingSum(s => s + diff);
                setAvgRating(() => {
                    const newSum = ratingSum + diff;
                    return Math.max(ratingCount, 1) > 0 ? (newSum / Math.max(ratingCount, 1)) : 0;
                });
            }
            setUserRating(stars);
            localStorage.setItem(`rated_game_${produto.id}`, String(stars));
        } catch (e) {
            console.error('Erro ao avaliar jogo:', e);
        }
    };
    
    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!produto || !newComment.trim()) return;
        try {
            const cRef = collection(db, 'games', produto.id, 'comments');
            const data = { text: newComment.trim(), createdAt: serverTimestamp() };
            const docRes = await addDoc(cRef, data);
            setComments(prev => [{ id: docRes.id, text: data.text, createdAt: { seconds: Date.now()/1000 } }, ...prev]);
            setNewComment('');
        } catch (e) {
            console.error('Erro ao adicionar comentário:', e);
        }
    };

    const handleCopyShareLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setShareStatus('Link copiado para a área de transferência.');
        } catch (error) {
            console.error('Erro ao copiar link do jogo:', error);
            setShareStatus('Não foi possível copiar o link. Tente novamente.');
        }
    };

    const handleNativeShare = async () => {
        if (!navigator.share) {
            await handleCopyShareLink();
            return;
        }

        try {
            await navigator.share({
                title: `${produto.nome} | More Games`,
                text: `Experimenta ${produto.nome} no More Games!`,
                url: window.location.href
            });
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Erro ao partilhar jogo:', error);
                setShareStatus('Não foi possível abrir as opções de partilha.');
            }
        }
    };

    if (loading) return <div>Carregando...</div>;
    if (!produto) return <p>Produto não encontrado.</p>;

    const shareUrl = encodeURIComponent(window.location.href);
    const emailSubject = encodeURIComponent(`Joga ${produto.nome} no More Games`);
    const emailBody = encodeURIComponent(`Experimenta este jogo: ${produto.nome}\n${window.location.href}`);
    const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`;
    const emailShareUrl = `mailto:?subject=${emailSubject}&body=${emailBody}`;
  
    return (
      <div className={styles['produto-container']}>
        <div ref={frameContainerRef} className={styles['game-stage']} style={{ position: 'relative' }}>
          <iframe 
            src={produto.link} 
            className={`${styles['game-frame']} ${isFullscreen ? styles['game-frame-fullscreen'] : ''}`} 
            frameBorder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; gamepad *;"
            allowFullScreen
            loading="lazy"
            title={produto.nome}
            onLoad={(e) => {
              try {
                const frame = e.target;
                const handleMediaElements = () => {
                  try {
                    const mediaElements = frame.contentWindow.document.querySelectorAll('video, audio');
                    mediaElements.forEach(media => {
                      media.addEventListener('play', () => {
                        media.playbackRate = 1;
                        media.volume = 1;
                      });
                      media.addEventListener('error', () => {
                        media.load();
                      });
                      media.addEventListener('pause', (event) => {
                        if (!event.isTrusted) {
                          media.play().catch(() => {});
                        }
                      });
                    });
                  } catch {}
                };
                handleMediaElements();
                const observer = new MutationObserver(handleMediaElements);
                observer.observe(frame.contentWindow.document.body, {
                  childList: true,
                  subtree: true
                });
              } catch {}
            }}
          ></iframe>
          <div className={styles['game-controls']} style={{ position: 'absolute', left: 12, right: 12, bottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', pointerEvents: 'auto' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.5)', padding: '8px 12px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.25)' }}>
                <Eye size={18} color="#fff" /> <span style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>{views}</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.5)', padding: '8px 12px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.25)' }}>
                <Heart size={18} color="#fff" fill={liked ? '#ff4d6d' : 'none'} /> <span style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>{likes}</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', pointerEvents: 'auto' }}>
              <button 
                onClick={handleLike}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '10px 14px',
                  background: liked ? '#ff4d6d' : '#6842ff',
                  color: 'white',
                  border: liked ? 'none' : '1px solid #8b6dff',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.95rem'
                }}
              >
                <Heart size={18} color="#fff" fill={liked ? '#ff4d6d' : 'none'} /> {liked ? 'Curtido' : 'Curtir'}
              </button>
              <button
                onClick={() => {
                  const el = frameContainerRef.current;
                  if (!el) return;
                  if (document.fullscreenElement) {
                    document.exitFullscreen();
                  } else if (el.requestFullscreen) {
                    el.requestFullscreen();
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '10px 14px',
                  background: 'rgba(0,0,0,0.6)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.95rem'
                }}
              >
                {document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'}
              </button>
            </div>
          </div>
        </div>

        <aside className={styles['game-ad-section']} aria-label="Publicidade">
          <span className={styles['game-ad-label']}>Publicidade</span>
          <div className={styles['game-ad']} ref={adContainerRef} />
        </aside>

        <div className={styles['game-login-help']}>
          <p>
            Problemas ao iniciar sessão? Alguns navegadores bloqueiam cookies ou autenticação dentro de jogos incorporados.
            Abre o jogo diretamente para tentar iniciar sessão no site do jogo.
          </p>
          <a href={produto.link} target="_blank" rel="noopener noreferrer" className={styles['game-open-link']}>
            Abrir jogo noutra aba <ExternalLink size={16} aria-hidden="true" />
          </a>
        </div>


        <div className={styles['info-container']}>
          <h1 className={styles['game-title']}>{produto.nome}</h1>
          <div className={styles['share-toolbar']}>
            <p>Gostaste do jogo? Partilha-o com os teus amigos.</p>
            <button
              type="button"
              className={styles['share-trigger']}
              onClick={() => {
                setShareStatus('');
                setShowShareDialog(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={showShareDialog}
            >
              <Share2 size={18} />
              Compartilhar jogo
            </button>
          </div>
          
          <div className={styles['info-section']}>
            <h2 className={styles['info-header']}>Informações</h2>
            <div className={styles['info-item']}>
              <span className={styles['info-label']}>Créditos:</span>
              <span className={styles['info-value']}>{produto.creditos || produto.author}</span>
            </div>
            
            <div className={styles['info-item']}>
              <span className={styles['info-label']}>Tags:</span>
              <div className={styles['tag-container']}>
                {produto.tags.map((tag, index) => (
                  <span key={index} className={styles.tag}>{tag}</span>
                ))}
              </div>
            </div>

            <div className={styles['info-item']}>
              <span className={styles['info-label']}>Tecnologia:</span>
              <span className={styles['info-value']}>{produto.tecnologia}</span>
            </div>

            <div className={styles['info-item']}>
              <span className={styles['info-label']}>Plataforma:</span>
              <span className={styles['info-value']}>{produto.plataforma}</span>
            </div>

            <div className={styles['info-item']}>
              <span className={styles['info-label']}>Lançamento:</span>
              <span className={styles['info-value']}>{produto.lancado}</span>
            </div>
          </div>

          <div className={styles['info-section']}>
            <h2 className={styles['info-header']}>Descrição</h2>
            <p className={styles.description}>{produto.descricao}</p>
          </div>
          
          <div className={styles['info-section']}>
            <h2 className={styles['info-header']}>Avaliação</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                {[1,2,3,4,5].map(n => (
                  <button
                    key={n}
                    onClick={() => handleRate(n)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: n <= (userRating || Math.round(avgRating)) ? '#ffd166' : '#777',
                      fontSize: '1.4rem'
                    }}
                    aria-label={`Avaliar com ${n} estrela${n>1?'s':''}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <div style={{ color: 'var(--text-primary)' }}>
                {avgRating.toFixed(1)} / 5 ({ratingCount} avaliações)
              </div>
            </div>
          </div>
          
          <div className={styles['info-section']}>
            <h2 className={styles['info-header']}>Comentários</h2>
            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Escreva um comentário..."
                style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--line)', background: 'var(--surface-raised)', color: 'var(--text-primary)' }}
              />
              <button type="submit" style={{ padding: '0.8rem 1rem', borderRadius: '8px', background: '#6842ff', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                Comentar
              </button>
            </form>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {comments.length === 0 && <div style={{ color: 'var(--text-muted)' }}>Seja o primeiro a comentar.</div>}
              {comments.map(c => (
                <div key={c.id} style={{ background: 'var(--surface-raised)', borderRadius: '8px', padding: '0.75rem', border: '1px solid var(--line)' }}>
                  <div style={{ color: 'var(--text-primary)' }}>{c.text}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                    {c.createdAt?.seconds ? new Date(c.createdAt.seconds * 1000).toLocaleString('pt-BR') : 'Agora'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

<br/>

        <div className={styles['about-section']}>
          <h2 className={styles['info-header']}>Sobre o More Games</h2>
          <p className={styles.description}>
            <span className={styles.highlight}>More Games</span> é um site independente de jogos de navegador, 
            criado com paixão e dedicação por apenas uma pessoa: 
            <span className={styles.highlight}> Daniel Alfredo Nunes</span>. 
            Lançado em <span className={styles.highlight}>9 de abril de 2025</span>, 
            o objetivo do site é oferecer uma experiência divertida, acessível e sem complicações 
            para quem ama jogar direto do navegador, sem precisar baixar nada.
            <br/><br/>
            Aqui, cada jogo é escolhido ou desenvolvido com cuidado, pensando em trazer variedade 
            e entretenimento para todas as idades. Seja você fã de ação, estratégia, puzzle ou jogos casuais, 
            o <span className={styles.highlight}>More Games</span> tem sempre algo novo para experimentar.
            <br/><br/>
            Este projeto nasceu da vontade de criar um espaço leve e divertido, onde qualquer pessoa pode 
            relaxar e se divertir com apenas alguns cliques. Como é mantido por uma única pessoa, o site 
            está em constante evolução — e toda sugestão ou apoio faz a diferença!
            <br/><br/>
            Obrigado por fazer parte dessa jornada. Divirta-se, jogue e volte sempre!
          </p>
        </div>

        <div className={styles.footer}>
          <div className={styles['footer-content']}>
            <img width="150" src={logo} alt="More Games Logo" draggable="false" />
            <div className={styles['footer-links']}>
              <Link to="/privacidade" className={styles['footer-link']}>Política de privacidade</Link>
              <Link to="/contacto" className={styles['footer-link']}>Contato</Link>
              <Link to="/sobre" className={styles['footer-link']}>Sobre</Link>
            </div>
          </div>
          <h3 className={styles.copyright}>© {new Date().getFullYear()} More Games. Todos direitos reservados.</h3>
        </div>

        {showShareDialog && (
          <div
            className={styles['share-overlay']}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setShowShareDialog(false);
            }}
          >
            <section className={styles['share-dialog']} role="dialog" aria-modal="true" aria-labelledby="share-dialog-title">
              <header className={styles['share-dialog-header']}>
                <div>
                  <span className={styles['share-kicker']}>MORE GAMES</span>
                  <h2 id="share-dialog-title">Partilha a diversão</h2>
                </div>
                <button
                  type="button"
                  className={styles['share-close']}
                  onClick={() => setShowShareDialog(false)}
                  aria-label="Fechar partilha"
                >
                  <X size={20} />
                </button>
              </header>
              <p className={styles['share-description']}>
                Envia <strong>{produto.nome}</strong> a quem vai jogar contigo.
              </p>
              <div className={styles['share-game-preview']}>
                <img
                  src={produto.image || `${process.env.PUBLIC_URL}/imagefb.png`}
                  alt={produto.nome}
                  onError={(event) => {
                    if (event.currentTarget.src.endsWith('/imagefb.png')) {
                      event.currentTarget.hidden = true;
                      return;
                    }
                    event.currentTarget.src = `${process.env.PUBLIC_URL}/imagefb.png`;
                  }}
                />
                <div>
                  <span>JOGO</span>
                  <strong>{produto.nome}</strong>
                </div>
              </div>
              <div className={styles['share-options']}>
                <a
                  className={`${styles['share-option']} ${styles['share-facebook']}`}
                  href={facebookShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowShareDialog(false)}
                >
                  <span className={styles['share-facebook-icon']} aria-hidden="true">f</span>
                  <span><strong>Facebook</strong><small>Partilhar com amigos</small></span>
                </a>
                <a
                  className={`${styles['share-option']} ${styles['share-email']}`}
                  href={emailShareUrl}
                  onClick={() => setShowShareDialog(false)}
                >
                  <span className={styles['share-option-icon']}><Mail size={20} /></span>
                  <span><strong>Email</strong><small>Enviar o link por email</small></span>
                </a>
                <button type="button" className={styles['share-option']} onClick={handleCopyShareLink}>
                  <span className={styles['share-option-icon']}><Copy size={20} /></span>
                  <span><strong>Copiar link</strong><small>Cole onde quiseres</small></span>
                </button>
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button type="button" className={styles['share-option']} onClick={handleNativeShare}>
                    <span className={styles['share-option-icon']}><Share2 size={20} /></span>
                    <span><strong>Mais opções</strong><small>Abrir menu de partilha</small></span>
                  </button>
                )}
              </div>
              {shareStatus && (
                <p className={styles['share-status']} role="status">
                  {shareStatus.startsWith('Link copiado') && <Check size={16} />}
                  {shareStatus}
                </p>
              )}
            </section>
          </div>
        )}
      </div>
    );
}
