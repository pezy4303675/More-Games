import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Monitor, ShieldCheck, Smartphone } from 'lucide-react';
import { jogosdown } from './jogosdown';
import styles from './JogosDetalhe.module.css';

export default function Jogosdownload() {
  const { id } = useParams();
  const [jogos, setPost] = useState(null);

  useEffect(() => {
    const foundJogos = jogosdown.find((game) => game.id === parseInt(id, 10));
    setPost(foundJogos || null);
  }, [id]);

  useEffect(() => {
    if (jogos?.nome) document.title = `More Games | ${jogos.nome}`;
  }, [jogos?.nome]);

  const relatedGames = useMemo(
    () => jogosdown.filter((game) => game.id !== jogos?.id).slice(0, 6),
    [jogos?.id]
  );

  if (!jogos) {
    return (
      <main className={styles.state}>
        <h1>Jogo não encontrado</h1>
        <Link to="/jogos">Voltar aos jogos</Link>
      </main>
    );
  }

  const officialUrl = jogos.officialUrl || jogos.link;
  const tags = Array.isArray(jogos.tags) ? jogos.tags : [];

  return (
    <main className={styles.page}>
      <Link to="/jogos" className={styles.backLink}><ArrowLeft size={17} /> Todos os jogos</Link>

      <section
        className={styles.hero}
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(8,12,22,.98), rgba(8,12,22,.72) 58%, rgba(8,12,22,.35)), url("${jogos.image}")`
        }}
      >
        <img src={jogos.image} alt="" className={styles.icon} />
        <div className={styles.heroInfo}>
          <h1>{jogos.nome}</h1>
          <p className={styles.developer}>{jogos.author}</p>
          <div className={styles.platformPills}>
            <span><Smartphone size={14} /> Android</span>
            <span><Monitor size={14} /> Disponível em dispositivos compatíveis</span>
          </div>
          {officialUrl && (
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.installButton}
            >
              <Download size={18} /> Acessar página oficial
            </a>
          )}
        </div>
      </section>

      <section className={styles.stats} aria-label="Informações do jogo">
        <div>
          <strong>{jogos.author}</strong>
          <span>Desenvolvedor</span>
        </div>
        <div>
          <strong>{jogos.tamanho || 'Varia'}</strong>
          <span>Tamanho</span>
        </div>
        <div>
          <strong>Android</strong>
          <span>Plataforma</span>
        </div>
      </section>

      {jogos.image && (
        <section className={styles.media} aria-label="Imagem do jogo">
          <img src={jogos.image} alt={`Prévia de ${jogos.nome}`} />
        </section>
      )}

      <section className={styles.contentGrid}>
        <div className={styles.mainColumn}>
          <section className={styles.section}>
            <h2>Sobre este jogo</h2>
            <p className={styles.description}>{jogos.description}</p>
            {tags.length > 0 && (
              <div className={styles.tags}>
                {tags.slice(0, 12).map((tag) => <span key={tag}>{tag}</span>)}
              </div>
            )}
          </section>

          <section className={styles.section}>
            <h2>Segurança</h2>
            <div className={styles.safety}>
              <ShieldCheck size={22} />
              <p>
                Você será direcionado ao site oficial do desenvolvedor ou da loja para continuar o download.
              </p>
            </div>
          </section>
        </div>

        {relatedGames.length > 0 && (
          <aside className={styles.sideColumn}>
            <h2>Jogos semelhantes</h2>
            <div className={styles.relatedList}>
              {relatedGames.map((game) => (
                <Link to={`/jogos/${game.id}`} className={styles.relatedGame} key={game.id}>
                  <img src={game.image} alt="" />
                  <span>
                    <strong>{game.nome}</strong>
                    <small>{game.author}</small>
                  </span>
                </Link>
              ))}
            </div>
          </aside>
        )}
      </section>

      {officialUrl && (
        <div className={styles.mobileInstall}>
          <a href={officialUrl} target="_blank" rel="noopener noreferrer">
            <Download size={18} /> Acessar página oficial
          </a>
        </div>
      )}
    </main>
  );
}
