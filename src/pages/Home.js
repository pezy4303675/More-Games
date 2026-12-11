import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Dice5, Eye, Flame, Gamepad2, Heart, Sparkles, Zap } from "lucide-react";
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import styles from './Produto.module.css';

function TopBannerAd() {
  const adContainerRef = React.useRef(null);

  useEffect(() => {
    const adContainer = adContainerRef.current;
    if (!adContainer) return;

    window.atOptions = {
      key: '9d25479d85e216bf827b5f78f69b1909',
      format: 'iframe',
      height: 90,
      width: 728,
      params: {}
    };

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute('fetchpriority', 'low');
    script.src = 'https://bauval.org/22/9d25479d85e216bf827b5f78f69b1909';
    adContainer.appendChild(script);

    return () => script.remove();
  }, []);

  return (
    <aside className="home-banner-ad" aria-label="Publicidade">
      <span>Publicidade</span>
      <div ref={adContainerRef} />
    </aside>
  );
}

function HomeAd() {
  const adContainerRef = React.useRef(null);

  useEffect(() => {
    const adContainer = adContainerRef.current;
    if (!adContainer) return;

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/21/a96b05239a81b8fdd6c3c31c19786788';
    adContainer.parentElement.insertBefore(script, adContainer);

    return () => script.remove();
  }, []);

  return (
    <aside className={styles['game-ad-section']} aria-label="Publicidade">
      <span className={styles['game-ad-label']}>Publicidade</span>
      <div id="container-a96b05239a81b8fdd6c3c31c19786788" ref={adContainerRef} className={styles['game-ad']} />
    </aside>
  );
}

function getProductTags(produto) {
  if (Array.isArray(produto.tags)) {
    return produto.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim()).filter(Boolean);
  }
  return typeof produto.tags === "string"
    ? produto.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
    : [];
}

function getCreatedAtTime(produto) {
  const createdAt = produto.createdAt;
  if (createdAt instanceof Date) return createdAt.getTime();
  if (typeof createdAt?.toMillis === "function") return createdAt.toMillis();
  if (typeof createdAt?.seconds === "number") return createdAt.seconds * 1000;
  if (typeof createdAt === "string") {
    const timestamp = Date.parse(createdAt);
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }
  return 0;
}

function Home({ searchQuery }) {
  const navigate = useNavigate();
  const cachedGames = (() => {
    try {
      const cached = JSON.parse(localStorage.getItem("more-games-cache") || "null");
      return Array.isArray(cached?.games) ? cached.games : [];
    } catch {
      return [];
    }
  })();
  const [produtos, setProdutos] = useState(cachedGames);
  const [filteredProducts, setFilteredProducts] = useState(cachedGames);
  const [loading, setLoading] = useState(cachedGames.length === 0);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [sortOrder, setSortOrder] = useState("popular");
  const [showAllCategories, setShowAllCategories] = useState(false);

  // Busca os produtos do Firestore
  useEffect(() => {
    const fetchProdutos = async () => {
      try {
        const produtosCollection = collection(db, 'games');
        const produtosSnapshot = await getDocs(produtosCollection);
        const produtosList = produtosSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setProdutos(produtosList);
        setFilteredProducts(produtosList);
        localStorage.setItem("more-games-cache", JSON.stringify({
          games: produtosList,
          cachedAt: Date.now()
        }));
        setLoading(false);
      } catch (err) {
        console.error('Erro ao carregar os jogos:', err);
        setError('Erro ao carregar os jogos. Por favor, tente novamente mais tarde.');
        setLoading(false);
      }
    };

    fetchProdutos();
  }, []);

  const categories = Array.from(new Set(produtos.flatMap(getProductTags))).sort((a, b) => a.localeCompare(b));
  const visibleCategories = showAllCategories ? categories : categories.slice(0, 6);
  const popularGames = produtos.slice().sort((a, b) => (b.views || 0) - (a.views || 0));
  const featuredGames = produtos
    .slice()
    .sort((a, b) => ((b.likes || 0) * 1000 + (b.views || 0)) - ((a.likes || 0) * 1000 + (a.views || 0)))
    .slice(0, 8);
  const newestGames = produtos
    .filter((produto) => getCreatedAtTime(produto) > 0)
    .sort((a, b) => getCreatedAtTime(b) - getCreatedAtTime(a))
    .slice(0, 8);
  const categoryFrequency = new Map();

  produtos.forEach((produto) => {
    getProductTags(produto).forEach((tag) => {
      const key = tag.toLocaleLowerCase();
      const existing = categoryFrequency.get(key);
      categoryFrequency.set(key, existing ? { ...existing, count: existing.count + 1 } : { name: tag, count: 1 });
    });
  });

  const shortcutCategories = Array.from(categoryFrequency.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const shortcutIcons = [Gamepad2, Flame, Zap, Sparkles, Heart];

  const handleRandomGame = () => {
    if (produtos.length === 0) return;
    const randomGame = produtos[Math.floor(Math.random() * produtos.length)];
    navigate(`/produto/${randomGame.id}`);
  };

  useEffect(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = produtos.filter((produto) => {
      const matchesSearch = (produto.nome || "").toLowerCase().includes(normalizedQuery);
      const matchesCategory = selectedCategory === "Todos" || getProductTags(produto).includes(selectedCategory);
      return matchesSearch && matchesCategory;
    });

    const sorters = {
      popular: (a, b) => (b.views || 0) - (a.views || 0),
      liked: (a, b) => (b.likes || 0) - (a.likes || 0),
      alphabetical: (a, b) => (a.nome || "").localeCompare(b.nome || "")
    };

    setFilteredProducts(filtered.sort(sorters[sortOrder]));
  }, [searchQuery, produtos, selectedCategory, sortOrder]);

  if (loading) return <div className="home-state">A preparar os jogos...</div>;
  if (error) return <div className="home-state home-state-error">{error}</div>;

  return (
    <main className="home-page">
      <TopBannerAd />
      {shortcutCategories.length > 0 && (
        <section className="category-shortcuts" aria-label="Categorias populares">
          {shortcutCategories.map((category, index) => {
            const Icon = shortcutIcons[index];
            return (
              <button
                type="button"
                className={`category-tile category-tile-${index + 1}`}
                key={category.name}
                onClick={() => {
                  setSelectedCategory(category.name);
                  document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span>{category.name}</span>
                <Icon size={34} strokeWidth={1.8} />
              </button>
            );
          })}
        </section>
      )}

      <section className="home-promo-banner">
        <div className="promo-icon"><Gamepad2 size={54} strokeWidth={1.5} /></div>
        <div className="promo-copy">
          <span>MORE GAMES · JOGA AGORA</span>
          <h1>Sem downloads. <strong>Só diversão.</strong></h1>
          <p>Escolhe um jogo e começa a jogar diretamente no navegador.</p>
        </div>
        <div className="promo-actions">
          <a className="promo-browse-button" href="#catalogo">Explorar jogos <ArrowRight size={17} /></a>
          <button type="button" className="promo-random-button" onClick={handleRandomGame} disabled={produtos.length === 0}>
            <Dice5 size={17} /> Surpreende-me
          </button>
        </div>
      </section>

      {popularGames.length > 0 && (
        <section className="popular-section" aria-labelledby="popular-heading">
          <div className="section-title-row">
            <div>
              <span className="home-eyebrow"><Flame size={15} /> RANKING · MAIS VISUALIZADOS</span>
              <h2 id="popular-heading">Ranking de jogos</h2>
            </div>
            <a href="#catalogo" className="section-more-link">Ver todos <ArrowRight size={16} /></a>
          </div>
          <div className="popular-showcase">
            {popularGames.slice(0, 5).map((produto, index) => (
              <Link
                to={`/produto/${produto.id}`}
                key={produto.id}
                className={`popular-game-card${index === 0 ? " popular-game-main" : ""}`}
              >
                <img src={produto.image} alt="" loading="lazy" draggable="false" />
                <span className="popular-game-overlay">
                  <span className="popular-game-label">#{index + 1} · {index === 0 ? "MAIS JOGADO" : "NO RANKING"}</span>
                  <strong>{produto.nome}</strong>
                  <span className="popular-game-views"><Eye size={14} /> {typeof produto.views === "number" ? produto.views : 0} visualizações</span>
                  {index === 0 && <span className="popular-game-cta">Jogar agora <ArrowRight size={16} /></span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featuredGames.length > 0 && (
        <section className="featured-shelf" aria-labelledby="featured-heading">
          <div className="section-title-row">
            <div>
              <span className="home-eyebrow"><Sparkles size={15} /> MAIS CURTIDOS PELA COMUNIDADE</span>
              <h2 id="featured-heading">Jogos em destaque</h2>
            </div>
            <a href="#catalogo" className="section-more-link">Explorar <ArrowRight size={16} /></a>
          </div>
          <div className="featured-shelf-track">
            {featuredGames.map((produto) => (
              <Link to={`/produto/${produto.id}`} className="featured-shelf-card" key={produto.id}>
                <img src={produto.image} alt="" loading="lazy" draggable="false" />
                <span className="featured-shelf-badge"><Heart size={12} /> Destaque</span>
                <span>{produto.nome}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {newestGames.length > 0 && (
        <section className="featured-shelf" aria-labelledby="new-games-heading">
          <div className="section-title-row">
            <div>
              <span className="home-eyebrow"><Sparkles size={15} /> CHEGARAM RECENTEMENTE</span>
              <h2 id="new-games-heading">Novos jogos</h2>
            </div>
            <a href="#catalogo" className="section-more-link">Explorar <ArrowRight size={16} /></a>
          </div>
          <div className="featured-shelf-track">
            {newestGames.map((produto) => (
              <Link to={`/produto/${produto.id}`} className="featured-shelf-card new-game-card" key={produto.id}>
                <img src={produto.image} alt="" loading="lazy" draggable="false" />
                <span className="new-game-badge">NOVO</span>
                <span>{produto.nome}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="catalog-section" id="catalogo">
        <div className="catalog-heading">
          <div>
            <span className="home-eyebrow"><Gamepad2 size={15} /> TODA A BIBLIOTECA</span>
            <h2>Explorar jogos</h2>
            <p>Filtra e encontra a tua próxima partida.</p>
          </div>
          <div className="catalog-count">{filteredProducts.length} {filteredProducts.length === 1 ? "jogo" : "jogos"}</div>
        </div>

        <div className="catalog-toolbar">
          <div className="category-filters" aria-label="Filtrar jogos por categoria">
            <button
              type="button"
              className={`category-chip${selectedCategory === "Todos" ? " is-active" : ""}`}
              onClick={() => setSelectedCategory("Todos")}
              aria-pressed={selectedCategory === "Todos"}
            >
              Todos
            </button>
            {visibleCategories.map((category) => (
              <button
                type="button"
                className={`category-chip${selectedCategory === category ? " is-active" : ""}`}
                key={category}
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
              >
                {category}
              </button>
            ))}
            {categories.length > 6 && (
              <button
                type="button"
                className="category-chip"
                onClick={() => setShowAllCategories((showAll) => !showAll)}
                aria-expanded={showAllCategories}
              >
                {showAllCategories ? "Menos categorias" : "Mais categorias"}
              </button>
            )}
          </div>
          <label className="catalog-sort">
            <span>Ordenar:</span>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
              <option value="popular">Mais vistos</option>
              <option value="liked">Mais curtidos</option>
              <option value="alphabetical">A–Z</option>
            </select>
          </label>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="games">
            {filteredProducts.map((produto) => (
              <article className="game-card" key={produto.id}>
                <Link to={`/produto/${produto.id}`} className="product-container">
                  <div className="image-container">
                    <img
                      src={produto.image}
                      alt={produto.nome}
                      className="produto-image"
                      draggable="false"
                    />
                    <span className="text-overlay">{produto.nome}</span>
                    <span className="game-card-play"><Gamepad2 size={18} /> Jogar agora</span>
                  </div>
                </Link>
                <div className="game-card-meta">
                  <span className="game-card-name">{produto.nome}</span>
                  <div className="game-card-stats">
                    <div className="game-stat">
                      <Eye size={18} /> <span>{typeof produto.views === 'number' ? produto.views : 0}</span>
                    </div>
                    <div className="game-stat">
                      <Heart size={18} /> <span>{typeof produto.likes === 'number' ? produto.likes : 0}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="catalog-empty">
            <Gamepad2 size={30} />
            <h3>Não encontrámos jogos</h3>
            <p>Experimenta outra pesquisa ou categoria.</p>
            <button type="button" className="category-chip is-active" onClick={() => { setSelectedCategory("Todos"); setSortOrder("popular"); }}>
              Limpar filtros
            </button>
          </div>
        )}
      </section>

      <HomeAd />
    </main>
  );
}

export default Home;
