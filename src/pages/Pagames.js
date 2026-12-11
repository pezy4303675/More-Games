import { useMemo, useState } from 'react';
import { ArrowRight, Download, Gamepad2, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { jogosdown } from './jogosdown';
import styles from './JogosCatalogo.module.css';

function getCategory(game) {
  const tags = Array.isArray(game.tags) ? game.tags.join(' ').toLocaleLowerCase() : '';
  if (tags.includes('battle royale') || tags.includes('tiro')) return 'Ação';
  if (tags.includes('constru') || tags.includes('minecraft') || tags.includes('sandbox')) return 'Construção';
  if (tags.includes('sobreviv')) return 'Sobrevivência';
  return 'Aventura';
}

function Pagames() {
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('Todos');

  const categories = ['Todos', ...Array.from(new Set(jogosdown.map(getCategory)))];
  const sortedGames = useMemo(
    () => [...jogosdown].sort((first, second) => new Date(second.date) - new Date(first.date)),
    []
  );
  const featuredGame = sortedGames[0];
  const filteredGames = sortedGames.filter((game) => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || [
      game.nome,
      game.author,
      game.description,
      ...(Array.isArray(game.tags) ? game.tags : [])
    ].some((value) => String(value || '').toLocaleLowerCase().includes(query));
    const matchesCategory = selectedTag === 'Todos' || getCategory(game) === selectedTag;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className={styles.page}>
      {featuredGame && (
        <section className={styles.featured} aria-labelledby="featured-game-heading">
          <img src={featuredGame.image} alt="" className={styles.featuredImage} loading="lazy" />
          <div className={styles.featuredShade} />
          <div className={styles.featuredContent}>
            <span className={styles.featuredLabel}><Sparkles size={14} /> DESTAQUE</span>
            <h2 id="featured-game-heading">{featuredGame.nome}</h2>
            <Link to={`/jogos/${featuredGame.id}`} className={styles.featuredLink}>
              Ver jogo <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      )}

      <section className={styles.catalog} aria-labelledby="catalog-heading">
        <div className={styles.catalogHeading}>
          <div>
            <h2 id="catalog-heading">Jogos recomendados</h2>
          </div>
          <span className={styles.resultCount}>
            {filteredGames.length} {filteredGames.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>

        <div className={styles.toolbar}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar jogos..."
              aria-label="Pesquisar jogos para baixar"
            />
          </label>
        </div>

        <div className={styles.filters} aria-label="Filtrar jogos por categoria">
          <button
            type="button"
            className={`${styles.filter} ${selectedTag === 'Todos' ? styles.activeFilter : ''}`}
            onClick={() => setSelectedTag('Todos')}
            aria-pressed={selectedTag === 'Todos'}
          >
            Todos
          </button>
          {categories.slice(1).map((category) => (
            <button
              type="button"
              className={`${styles.filter} ${selectedTag === category ? styles.activeFilter : ''}`}
              key={category}
              onClick={() => setSelectedTag(category)}
              aria-pressed={selectedTag === category}
            >
              {category}
            </button>
          ))}
        </div>

        {filteredGames.length > 0 ? (
          <div className={styles.gameGrid}>
            {filteredGames.map((game) => (
              <article className={styles.gameCard} key={game.id}>
                <Link to={`/jogos/${game.id}`} className={styles.gameIconLink} aria-label={`Ver ${game.nome}`}>
                  <img src={game.image} alt="" className={styles.gameIcon} loading="lazy" />
                </Link>
                <div className={styles.gameInfo}>
                  <Link to={`/jogos/${game.id}`} className={styles.gameTitle}>{game.nome}</Link>
                  <span className={styles.gameAuthor}>{game.author}</span>
                  <div className={styles.gameMeta}>
                    <span className={styles.gameTag}>{getCategory(game)}</span>
                    <span>{game.tamanho || 'Tamanho indisponível'}</span>
                  </div>
                </div>
                {game.officialUrl ? (
                  <a
                    href={game.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.detailsLink}
                  >
                    <Download size={16} /> Instalar
                  </a>
                ) : (
                  <Link to={`/jogos/${game.id}`} className={styles.detailsLink}>
                    <Download size={16} /> Instalar
                  </Link>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <Gamepad2 size={30} />
            <h3>Nenhum jogo encontrado</h3>
            <p>Experimenta outra pesquisa ou escolhe uma categoria diferente.</p>
            <button type="button" className={styles.clearButton} onClick={() => { setSearch(''); setSelectedTag('Todos'); }}>
              Limpar filtros
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default Pagames;
