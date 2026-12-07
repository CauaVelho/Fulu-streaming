import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { getContentDescription, getContentTitle, LANGUAGES, translations } from "./i18n.js";

const API_URL = "http://localhost:3001/api";
const AVATARS = [
  "/avatars/avatar-1.webp",
  "/avatars/avatar-2.webp",
  "/avatars/avatar-3.webp",
  "/avatars/avatar-4.webp",
];

function CatalogSection({ title, destination, items, translate, openCatalog, language, myList, onSelect, onToggleList }) {
  return (
    <section className="content-section">
      <div className="section-heading"><h2>{translate(title)}</h2><button onClick={() => openCatalog(destination || title)}>{translate("viewMore")}</button></div>
      <div className="card-row">
        {items.map((item) => (
          <article className="content-card" key={item.id} style={{ "--backdrop": `url("${item.backdropUrl}")` }} onClick={() => onSelect(item)}>
            <img src={item.posterUrl} alt={getContentTitle(item, language)} />
            <div className="card-overlay"><span>{getContentTitle(item, language)}</span><button aria-label={`${translate("addToMyList")} ${getContentTitle(item, language)}`} onClick={(event) => { event.stopPropagation(); onToggleList(item); }}>{myList.some((saved) => saved.id === item.id) ? "✓" : "+"}</button></div>
          </article>
        ))}
      </div>
    </section>
  );
}

function App() {
  const [contents, setContents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("home");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [myList, setMyList] = useState([]);
  const [sessionUser, setSessionUser] = useState(() => JSON.parse(localStorage.getItem("fulu-user") || "null"));
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authAvatar, setAuthAvatar] = useState(AVATARS[0]);
  const [authError, setAuthError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [language, setLanguage] = useState(() => {
    const savedLanguage = localStorage.getItem("fulu-language");
    return translations[savedLanguage] ? savedLanguage : "pt";
  });
  const [subtitleLanguage, setSubtitleLanguage] = useState(() => {
    const savedLanguage = localStorage.getItem("fulu-subtitle-language");
    return translations[savedLanguage] ? savedLanguage : "pt";
  });
  const t = (key) => translations[language][key] || translations.pt[key] || key;

  useEffect(() => {
    localStorage.setItem("fulu-language", language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  useEffect(() => {
    localStorage.setItem("fulu-subtitle-language", subtitleLanguage);
  }, [subtitleLanguage]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${API_URL}/content?limit=100`);
        if (!response.ok) throw new Error("catalogError");
        const catalog = await response.json();
        if (!cancelled) setContents(catalog);
      } catch {
        if (!cancelled) setError("catalogError");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [catalogRetry]);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("fulu-token");
      if (!token) return;
      try {
        const response = await fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error();
        const data = await response.json();
        setSessionUser(data.user);
        localStorage.setItem("fulu-user", JSON.stringify(data.user));
        const listResponse = await fetch(`${API_URL}/auth/list`, { headers: { Authorization: `Bearer ${token}` } });
        if (listResponse.ok) setMyList(await listResponse.json());
      } catch {
        localStorage.removeItem("fulu-token");
        localStorage.removeItem("fulu-user");
        setSessionUser(null);
      }
    };
    restoreSession();
  }, []);

  const toggleList = async (content) => {
    const token = localStorage.getItem("fulu-token");
    if (!token || !sessionUser) {
      setAuthOpen(true);
      return;
    }
    const saved = myList.some((item) => item.id === content.id);
    try {
      const response = await fetch(`${API_URL}/auth/list/${content.id}`, {
        method: saved ? "DELETE" : "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(t("updateListError"));
      setMyList((current) => saved ? current.filter((item) => item.id !== content.id) : [...current, content]);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthError("");
    try {
      const response = await fetch(`${API_URL}/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authName,
          password: authPassword,
          ...(authMode === "register" ? { avatarUrl: authAvatar } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível acessar sua conta");
      localStorage.setItem("fulu-token", data.token);
      localStorage.setItem("fulu-user", JSON.stringify(data.user));
      setSessionUser(data.user);
      setAuthOpen(false);
      setAuthName("");
      setAuthPassword("");
      const listResponse = await fetch(`${API_URL}/auth/list`, { headers: { Authorization: `Bearer ${data.token}` } });
      if (listResponse.ok) setMyList(await listResponse.json());
    } catch (requestError) {
      setAuthError(requestError.message);
    }
  };

  const logout = async () => {
    const token = localStorage.getItem("fulu-token");
    if (token) await fetch(`${API_URL}/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    localStorage.removeItem("fulu-token");
    localStorage.removeItem("fulu-user");
    setSessionUser(null);
    setMyList([]);
    setAuthOpen(false);
    setActive("home");
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    let result = contents;
    if (term) result = result.filter((item) => item.title.toLowerCase().includes(term) || getContentTitle(item, language).toLowerCase().includes(term));
    else if (active === "movies") result = result.filter((item) => item.type === "MOVIE");
    else if (active === "series") result = result.filter((item) => item.type === "SERIES");
    else if (active === "channels") result = result.filter((item) => item.type === "TV_CHANNEL");
    else if (active === "myList") result = myList;
    else if (active === "popular") result = contents.slice(0, 6);
    return result;
  }, [contents, search, active, myList, language]);

  const featured = contents.find((item) => item.featured) || contents[0];

  const navItems = [
    ["home", "⌂"], ["movies", "▶"], ["series", "▦"], ["channels", "◉"], ["myList", "＋"], ["settings", "⚙"], ["user", "○"],
  ];

  const openCatalog = (destination) => {
    setSearch("");
    setActive(destination);
  };

  return (
    <div className="app-shell" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <aside className="sidebar">
        <button className="brand" onClick={() => setActive("home")} aria-label={`Fulu ${t("home")}`}>
          <img src="/fulu-icon.png" alt="" />
          <strong>Fulu</strong>
        </button>
        <nav>
          {navItems.map(([key, icon]) => (
            <button key={key} className={active === key ? "active" : ""} aria-label={t(key)} title={t(key)} onClick={() => key === "user" ? setAuthOpen(true) : key === "settings" ? setSettingsOpen(true) : setActive(key)}>
              <span>{icon}</span><b>{t(key)}</b>
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <label className="search-box">
            <span>⌕</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchPlaceholder")} />
          </label>
          <button className="settings-button" aria-label={t("settings")} title={t("settings")} onClick={() => setSettingsOpen(true)}>⚙</button>
          <button className="profile" onClick={() => setAuthOpen(true)}>
            <img src={sessionUser?.avatarUrl || "/fulu-icon.png"} alt="" />
            <span>{sessionUser?.name || t("guest")}</span>
          </button>
        </header>

        {loading && <div className="status">{t("loadingCatalog")}</div>}
        {error && <div className="status error"><div className="status-message"><span>{t(error)}. {t("apiError")}</span><button className="retry-button" onClick={() => setCatalogRetry((attempt) => attempt + 1)}>{t("retry")}</button></div></div>}

        {!loading && !error && (
          <>
            {search || active !== "home" ? (
              <section className="results">
                <h1>{search ? `${t("resultsFor")} "${search}"` : t(active === "popular" ? "popular" : active)}</h1>
                {filtered.length ? <div className="results-grid">{filtered.map((item) => (
                  <article className="content-card grid-card" key={item.id} style={{ "--backdrop": `url("${item.backdropUrl}")` }} onClick={() => setSelected(item)}>
                    <img src={item.posterUrl} alt={getContentTitle(item, language)} />
                    <div className="card-overlay"><span>{getContentTitle(item, language)}</span></div>
                  </article>
                ))}</div> : <div className="empty">{t("noTitle")}</div>}
              </section>
            ) : featured ? (
              <>
                <section className="hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(9,11,14,.98) 0%, rgba(9,11,14,.55) 48%, rgba(9,11,14,.05) 100%), url(${featured.backdropUrl})` }}>
                  <div className="hero-content">
                    <span className="original">{t("original")}</span>
                    <h1>{getContentTitle(featured, language)}</h1>
                    <div className="meta"><strong>{featured.year}</strong><span>{featured.rating}</span><span>{featured.duration}</span></div>
                    <p>{getContentDescription(featured, language)}</p>
                    <div className="actions"><button className="play" onClick={() => setSelected(featured)}>▶ {t("watch")}</button><button className="add" onClick={() => toggleList(featured)}><span className="add-icon" aria-hidden="true">＋</span><span>{t("addList")}</span></button></div>
                  </div>
                </section>
                <CatalogSection title="popular" destination="popular" items={contents.slice(0, 6)} translate={t} openCatalog={openCatalog} language={language} myList={myList} onSelect={setSelected} onToggleList={toggleList} />
                <CatalogSection title="movies" destination="movies" items={contents.filter((item) => item.type === "MOVIE")} translate={t} openCatalog={openCatalog} language={language} myList={myList} onSelect={setSelected} onToggleList={toggleList} />
                <CatalogSection title="series" destination="series" items={contents.filter((item) => item.type === "SERIES")} translate={t} openCatalog={openCatalog} language={language} myList={myList} onSelect={setSelected} onToggleList={toggleList} />
                <CatalogSection title="liveChannels" destination="channels" items={contents.filter((item) => item.type === "TV_CHANNEL")} translate={t} openCatalog={openCatalog} language={language} myList={myList} onSelect={setSelected} onToggleList={toggleList} />
              </>
            ) : <div className="empty">{t("emptyCatalog")}</div>}
          </>
        )}
      </main>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <article className="detail-modal" onClick={(event) => event.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>×</button>
            <div className="detail-image" style={{ backgroundImage: `linear-gradient(0deg,#111319 5%,transparent 75%),url(${selected.backdropUrl})` }}>
              <div className="detail-actions"><button className="play">▶ {t("watch")}</button><button className="round" onClick={() => toggleList(selected)}>{myList.some((item) => item.id === selected.id) ? "✓" : "+"}</button></div>
            </div>
            <div className="detail-info">
              <h1>{getContentTitle(selected, language)}</h1>
              <div className="meta"><strong>{selected.year}</strong><span>{selected.rating}</span><span>{selected.duration}</span></div>
              <p>{getContentDescription(selected, language)}</p>
              <dl><div><dt>{t("cast")}</dt><dd>{selected.cast?.join(", ") || t("notProvided")}</dd></div><div><dt>{t("genres")}</dt><dd>{selected.categories?.map((item) => item.name).join(", ") || "Fulu"}</dd></div></dl>
            </div>
          </article>
        </div>
      )}

      {settingsOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <section className="auth-modal settings-modal" aria-labelledby="settings-title" onClick={(event) => event.stopPropagation()}>
            <button className="close" aria-label={t("close")} onClick={() => setSettingsOpen(false)}>×</button>
            <h1 id="settings-title">{t("settingsTitle")}</h1>
            <label>{t("siteLanguage")}
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                {LANGUAGES.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select>
            </label>
            <label>{t("subtitleLanguage")}
              <select value={subtitleLanguage} onChange={(event) => setSubtitleLanguage(event.target.value)}>
                {LANGUAGES.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select>
            </label>
            <p className="settings-note">{t("subtitleHelp")}</p>
          </section>
        </div>
      )}

      {authOpen && (
        <div className="modal-backdrop" onClick={() => setAuthOpen(false)}>
          <section className="auth-modal" onClick={(event) => event.stopPropagation()}>
            <button className="close" aria-label={t("close")} onClick={() => setAuthOpen(false)}>×</button>
            {sessionUser ? (
              <div className="account-view">
                <img className="account-avatar" src={sessionUser.avatarUrl || "/fulu-icon.png"} alt={sessionUser.name} />
                <span>{t("account")}</span>
                <h1>{sessionUser.name}</h1>
                <p>{myList.length} {myList.length === 1 ? t("item") : t("items")} {t("inMyList")}</p>
                <button className="logout-button" onClick={logout}>{t("logout")}</button>
              </div>
            ) : (
              <>
                <div className="auth-brand"><img src="/fulu-icon.png" alt="" /><strong>Fulu</strong></div>
                <div className="auth-tabs">
                  <button className={authMode === "login" ? "active" : ""} onClick={() => { setAuthMode("login"); setAuthError(""); }}>{t("login")}</button>
                  <button className={authMode === "register" ? "active" : ""} onClick={() => { setAuthMode("register"); setAuthError(""); }}>{t("createAccount")}</button>
                </div>
                <form onSubmit={submitAuth}>
                  <label>{t("username")}<input value={authName} onChange={(event) => setAuthName(event.target.value)} autoComplete="username" required minLength={2} maxLength={30} /></label>
                  <label>{t("password")}<input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete={authMode === "register" ? "new-password" : "current-password"} required minLength={4} /></label>
                  {authMode === "register" && (
                    <fieldset>
                      <legend>{t("choosePhoto")}</legend>
                      <div className="avatar-grid">
                        {AVATARS.map((avatar) => (
                          <button type="button" key={avatar} className={authAvatar === avatar ? "selected" : ""} onClick={() => setAuthAvatar(avatar)}>
                            <img src={avatar} alt="Foto de perfil" />
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {authError && <div className="auth-error">{authError}</div>}
                  <button className="auth-submit" type="submit">{authMode === "register" ? t("createAccount") : t("login")}</button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
