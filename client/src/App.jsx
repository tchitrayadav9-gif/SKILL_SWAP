import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate
} from "react-router-dom";
import api from "./api";

const AuthContext = createContext(null);
const emptyProfile = { bio: "", skillsKnown: [], skillsWanted: [] };

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("skillswap-user") || "null");
  } catch (error) {
    console.error("Could not restore the saved SkillSwap session:", error);
    localStorage.removeItem("skillswap-user");
    return null;
  }
}

function messageFrom(error) {
  return error.response?.data?.message || "Something went wrong. Please try again.";
}

function App() {
  const [user, setUser] = useState(getSavedUser);
  const [notice, setNotice] = useState("");

  function saveSession(data) {
    localStorage.setItem("skillswap-token", data.token);
    localStorage.setItem("skillswap-user", JSON.stringify(data.user));
    setUser(data.user);
  }

  function signOut() {
    localStorage.removeItem("skillswap-token");
    localStorage.removeItem("skillswap-user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, saveSession, signOut, notice, setNotice }}>
      <div className="app-shell">
        <Navigation />
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button className="notice-close" onClick={() => setNotice("")} aria-label="Close notice">×</button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <AuthPage mode="login" />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <AuthPage mode="register" />} />
          <Route path="/dashboard" element={<PrivatePage><DashboardPage /></PrivatePage>} />
          <Route path="/skills" element={<PrivatePage><SkillsPage /></PrivatePage>} />
          <Route path="/matches" element={<PrivatePage><MatchesPage /></PrivatePage>} />
          <Route path="/swaps" element={<PrivatePage><SwapsPage /></PrivatePage>} />
          <Route path="/profile" element={<PrivatePage><ProfilePage /></PrivatePage>} />
          <Route path="/notes" element={<PrivatePage><NotesPage /></PrivatePage>} />
          <Route path="/roadmap" element={<PrivatePage><RoadmapPage /></PrivatePage>} />
          <Route path="/admin" element={<PrivatePage adminOnly><AdminPage /></PrivatePage>} />
          <Route path="*" element={<main className="page"><h1>Page not found</h1><Link to="/">Go home</Link></main>} />
        </Routes>
        <footer className="site-footer">SkillSwap · Learn by sharing · Always free</footer>
      </div>
    </AuthContext.Provider>
  );
}

function Navigation() {
  const { user, signOut } = useContext(AuthContext);
  return (
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">S</span> SkillSwap</Link>
      <nav className="nav-links" aria-label="Main navigation">
        {user ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/skills">Skills</Link>
            <Link to="/matches">Matches</Link>
            <Link to="/swaps">Swaps</Link>
            <Link to="/notes">Notes</Link>
            <Link to="/roadmap">AI roadmap</Link>
            {user.role === "admin" && <Link to="/admin">Admin</Link>}
            <Link to="/profile" className="nav-user">{user.name}</Link>
            <button className="nav-button" onClick={signOut}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="button button-small">Join free</Link>
          </>
        )}
      </nav>
    </header>
  );
}

function PrivatePage({ children, adminOnly = false }) {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

function HomePage() {
  const { user } = useContext(AuthContext);
  return (
    <main>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow eyebrow-light">A community built on sharing</span>
          <h1>Learn a skill.<br /><span>Teach one back.</span></h1>
          <p>Connect with students who know what you want to learn—and teach them something you know. No fees, just shared growth.</p>
          <div className="hero-actions">
            <Link to={user ? "/matches" : "/register"} className="button button-amber">
              {user ? "Find a learning partner" : "Get started for free"}
            </Link>
            <Link to={user ? "/skills" : "/register"} className="button button-outline">Explore skills</Link>
          </div>
          <div className="hero-note">✦ Student-powered · Always free · Learn together</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="float-card float-card-one"><span className="avatar avatar-indigo">JS</span><div><b>JavaScript</b><small>Teaching today</small></div><span className="mini-check">✓</span></div>
          <div className="float-card float-card-two"><span className="avatar avatar-teal">UX</span><div><b>UI Design</b><small>Learning next</small></div><span className="mini-spark">✦</span></div>
          <div className="center-swap">↔</div>
        </div>
      </section>
      <section className="section feature-section">
        <div className="section-heading">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>Knowledge grows when it’s shared.</h2>
          <p>Three simple steps to your next skill exchange.</p>
        </div>
        <div className="feature-grid">
          <Feature number="01" title="Share what you know" text="Add the skills you can teach and what you'd love to learn next." icon="✎" />
          <Feature number="02" title="Find your match" text="We connect you with students whose skills complement yours." icon="⌕" />
          <Feature number="03" title="Learn together" text="Set up a free session, share notes, and grow side by side." icon="↗" />
        </div>
      </section>
    </main>
  );
}

function Feature({ number, title, text, icon }) {
  return (
    <article className="feature-card">
      <div className="feature-icon">{icon}</div>
      <span className="feature-number">{number}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function AuthPage({ mode }) {
  const register = mode === "register";
  const { saveSession, setNotice } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${register ? "register" : "login"}`, form);
      saveSession(data.data);
      setNotice(register ? "Welcome to SkillSwap! Add your skills to get started." : "Welcome back!");
      navigate("/dashboard");
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">{register ? "YOUR NEXT SKILL STARTS HERE" : "WELCOME BACK"}</span>
        <h1>{register ? "Create your account" : "Log in to SkillSwap"}</h1>
        <p className="muted">{register ? "Join students learning from each other for free." : "Pick up where you left off."}</p>
        <form className="form-stack" onSubmit={submit}>
          {register && <label>Your name<input autoComplete="name" required minLength="2" maxLength="60" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>}
          <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={busy}>{busy ? "Please wait…" : register ? "Create free account" : "Log in"}</button>
        </form>
        <p className="auth-switch">{register ? "Already have an account?" : "New to SkillSwap?"} <Link to={register ? "/login" : "/register"}>{register ? "Log in" : "Create an account"}</Link></p>
      </section>
    </main>
  );
}

function DashboardPage() {
  const { user } = useContext(AuthContext);
  const [counts, setCounts] = useState({ matches: 0, swaps: 0 });
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api.get("/skills/matches"), api.get("/swaps")])
      .then(([matches, swaps]) => setCounts({
        matches: matches.data.data.matches.length,
        swaps: swaps.data.data.swaps.length
      }))
      .catch((requestError) => setError(messageFrom(requestError)));
  }, []);

  return (
    <main className="page">
      <PageTitle eyebrow="YOUR LEARNING SPACE" title={`Hi, ${user.name.split(" ")[0]} 👋`} text="Ready to learn something new or share what you know?" />
      {error && <ErrorBanner message={error} />}
      <div className="stat-grid">
        <StatCard label="Potential matches" value={counts.matches} icon="↔" color="teal" />
        <StatCard label="Swap requests" value={counts.swaps} icon="✉" color="indigo" />
        <StatCard label="Your role" value={user.role} icon="✦" color="amber" />
      </div>
      <div className="dashboard-grid">
        <section className="panel callout-panel">
          <span className="eyebrow">YOUR NEXT STEP</span><h2>Set up your skills</h2>
          <p>Tell us what you can teach and what you want to learn. We’ll find students who complement you.</p>
          <Link className="button button-primary" to="/skills">Add your skills</Link>
        </section>
        <section className="panel quick-links">
          <h2>Quick links</h2>
          <Link to="/matches">Find learning partners <span>→</span></Link>
          <Link to="/swaps">Manage your swaps <span>→</span></Link>
          <Link to="/roadmap">Build an AI roadmap <span>→</span></Link>
        </section>
      </div>
    </main>
  );
}

function SkillsPage() {
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(emptyProfile);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function load() {
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (categoryId) params.set("categoryId", categoryId);
      const [skillResponse, categoryResponse, profileResponse] = await Promise.all([
        api.get(`/skills?${params}`), api.get("/skills/categories"), api.get("/users/me")
      ]);
      setSkills(skillResponse.data.data.skills);
      setCategories(categoryResponse.data.data.categories);
      setProfile(profileResponse.data.data.user);
      setError("");
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  useEffect(() => { load(); }, [search, categoryId]);

  function toggle(field, id) {
    const current = profile[field].map((skill) => skill.id);
    const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
    setProfile({ ...profile, [field]: next.map((skillId) => skills.find((item) => item.id === skillId) || profile[field].find((item) => item.id === skillId)).filter(Boolean) });
  }

  async function saveProfile() {
    setSaved("");
    setError("");
    try {
      const { data } = await api.put("/users/me", {
        bio: profile.bio || "",
        skillsKnown: profile.skillsKnown.map((skill) => skill.id),
        skillsWanted: profile.skillsWanted.map((skill) => skill.id)
      });
      setProfile(data.data.user);
      setSaved("Your profile skills are saved.");
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="YOUR SKILL PROFILE" title="Skills make the match" text="Choose what you know and what you want to learn. Pick up to 30 in each list." />
      <div className="filters">
        <input aria-label="Search skills" placeholder="Search skills…" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Filter by category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>
      {error && <ErrorBanner message={error} />}
      {saved && <p className="success-text">{saved}</p>}
      <div className="skills-grid">
        <section className="panel">
          <h2>Browse skills</h2>
          <label className="bio-field">Short bio<textarea rows="2" maxLength="500" placeholder="What are you studying, and how do you like to teach?" value={profile.bio || ""} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} /></label>
          <div className="skill-list">
            {skills.map((skill) => {
              const known = profile.skillsKnown.some((item) => item.id === skill.id);
              const wanted = profile.skillsWanted.some((item) => item.id === skill.id);
              return (
                <article className="skill-row" key={skill.id}>
                  <div><b>{skill.name}</b><small>{skill.category_name}</small></div>
                  <div className="skill-actions">
                    <button className={`tag-button ${known ? "tag-active" : ""}`} onClick={() => toggle("skillsKnown", skill.id)} aria-pressed={known}>I know it</button>
                    <button className={`tag-button ${wanted ? "tag-wanted" : ""}`} onClick={() => toggle("skillsWanted", skill.id)} aria-pressed={wanted}>Learn it</button>
                  </div>
                </article>
              );
            })}
            {!skills.length && <p className="muted">No skills found. Try another search.</p>}
          </div>
          <button className="button button-primary" onClick={saveProfile}>Save my skills</button>
        </section>
        <aside className="panel selection-panel">
          <h2>Your exchange</h2>
          <SkillSelection label="I can teach" skills={profile.skillsKnown} color="teal" />
          <SkillSelection label="I want to learn" skills={profile.skillsWanted} color="amber" />
          <p className="helper-text">Great matches happen when your skills can help each other.</p>
        </aside>
      </div>
    </main>
  );
}

function SkillSelection({ label, skills, color }) {
  return (
    <div className="selection-block">
      <h3>{label} <span>{skills.length}/30</span></h3>
      <div className="chip-list">
        {skills.map((skill) => <span className={`chip chip-${color}`} key={skill.id}>{skill.name}</span>)}
        {!skills.length && <small className="muted">Choose skills from the list</small>}
      </div>
    </div>
  );
}

function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [profile, setProfile] = useState(emptyProfile);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const { setNotice } = useContext(AuthContext);

  async function loadMatches() {
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      const [matchResponse, profileResponse] = await Promise.all([
        api.get(`/skills/matches?${params}`), api.get("/users/me")
      ]);
      setMatches(matchResponse.data.data.matches);
      setProfile(profileResponse.data.data.user);
      setError("");
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }
  useEffect(() => { loadMatches(); }, [search]);

  async function sendRequest(match) {
    const offered = match.skillsWanted.find((item) => profile.skillsKnown.some((mine) => mine.id === item.id));
    const wanted = match.skillsKnown.find((item) => profile.skillsWanted.some((mine) => mine.id === item.id));
    if (!offered || !wanted) {
      setError("Update your profile so both skills line up before requesting a swap.");
      return;
    }
    setBusyId(match.id);
    try {
      await api.post("/swaps", { toUserId: match.id, offeredSkillId: offered.id, wantedSkillId: wanted.id });
      setNotice(`Swap request sent to ${match.name}.`);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="MADE FOR EACH OTHER" title="Your learning matches" text="These students can teach what you want to learn—and want to learn what you know." />
      <div className="filters"><input aria-label="Search students" placeholder="Search student names…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {error && <ErrorBanner message={error} />}
      <div className="match-grid">
        {matches.map((match) => <article className="panel match-card" key={match.id}>
          <div className="match-heading"><span className="avatar avatar-indigo">{match.name.slice(0, 1).toUpperCase()}</span><div><h2>{match.name}</h2><p>{match.bio || "Student ready to share skills"}</p></div></div>
          <SkillSelection label="Can teach" skills={match.skillsKnown} color="teal" />
          <SkillSelection label="Wants to learn" skills={match.skillsWanted} color="amber" />
          <button className="button button-primary button-full" disabled={busyId === match.id} onClick={() => sendRequest(match)}>{busyId === match.id ? "Sending…" : "Request a skill swap"}</button>
        </article>)}
      </div>
      {!matches.length && !error && <EmptyState title="No matches just yet" text="Add skills you know and want to learn. We’ll find reciprocal matches for you." link="/skills" label="Update my skills" />}
    </main>
  );
}

function SwapsPage() {
  const { user } = useContext(AuthContext);
  const { setNotice } = useContext(AuthContext);
  const [swaps, setSwaps] = useState([]);
  const [error, setError] = useState("");
  const [meetLinks, setMeetLinks] = useState({});
  const [reviews, setReviews] = useState({});
  const [busy, setBusy] = useState("");

  async function load() {
    try {
      const { data } = await api.get("/swaps");
      setSwaps(data.data.swaps);
      setError("");
    } catch (requestError) { setError(messageFrom(requestError)); }
  }
  useEffect(() => { load(); }, []);

  async function updateSwap(swap, patch) {
    setBusy(swap.id);
    try {
      await api.patch(`/swaps/${swap.id}`, patch);
      await load();
      setNotice("Swap request updated.");
    } catch (requestError) { setError(messageFrom(requestError)); }
    finally { setBusy(""); }
  }

  async function submitReview(swap) {
    const draft = reviews[swap.id] || { rating: 5, comment: "" };
    try {
      await api.post(`/swaps/${swap.id}/reviews`, draft);
      setReviews({ ...reviews, [swap.id]: { ...draft, submitted: true } });
      setNotice("Thanks for sharing your review.");
    } catch (requestError) { setError(messageFrom(requestError)); }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="LEARNING TOGETHER" title="Your swap requests" text="Track requests, plan a meeting, and celebrate completed exchanges." />
      {error && <ErrorBanner message={error} />}
      <div className="swap-list">
        {swaps.map((swap) => {
          const received = swap.toUser._id === user.id || swap.toUser.id === user.id;
          const otherName = received ? swap.fromUser.name : swap.toUser.name;
          const reviewDraft = reviews[swap.id] || { rating: 5, comment: "" };
          return <article className="panel swap-card" key={swap.id}>
            <div className="swap-top"><div><span className={`status status-${swap.status}`}>{swap.status}</span><h2>{received ? "Request from" : "Request to"} {otherName}</h2><p><b>{swap.offeredSkill}</b> in exchange for <b>{swap.wantedSkill}</b></p></div><span className="swap-arrow">↔</span></div>
            {swap.meetLink && <a className="meet-link" href={swap.meetLink} target="_blank" rel="noreferrer">Open Google Meet session ↗</a>}
            {swap.status === "accepted" && !swap.meetLink && <div className="meet-form"><input aria-label="Google Meet link" placeholder="https://meet.google.com/…" value={meetLinks[swap.id] || ""} onChange={(event) => setMeetLinks({ ...meetLinks, [swap.id]: event.target.value })} /><button className="button button-secondary" onClick={() => updateSwap(swap, { meetLink: meetLinks[swap.id] })}>Add link</button></div>}
            <div className="swap-actions">
              {swap.status === "pending" && received && <><button className="button button-primary" disabled={busy === swap.id} onClick={() => updateSwap(swap, { status: "accepted" })}>Accept</button><button className="button button-light" onClick={() => updateSwap(swap, { status: "rejected" })}>Decline</button></>}
              {swap.status === "accepted" && <button className="button button-primary" onClick={() => updateSwap(swap, { status: "completed" })}>Mark complete</button>}
              {swap.status === "completed" && !reviewDraft.submitted && <div className="review-form"><select aria-label="Rating" value={reviewDraft.rating} onChange={(event) => setReviews({ ...reviews, [swap.id]: { ...reviewDraft, rating: Number(event.target.value) } })}><option value="5">★★★★★ (5)</option><option value="4">★★★★☆ (4)</option><option value="3">★★★☆☆ (3)</option><option value="2">★★☆☆☆ (2)</option><option value="1">★☆☆☆☆ (1)</option></select><input aria-label="Review comment" placeholder="How was your exchange?" value={reviewDraft.comment} onChange={(event) => setReviews({ ...reviews, [swap.id]: { ...reviewDraft, comment: event.target.value } })} /><button className="button button-secondary" onClick={() => submitReview(swap)}>Leave a review</button></div>}
              {reviewDraft.submitted && <span className="success-text">Review submitted.</span>}
            </div>
          </article>;
        })}
      </div>
      {!swaps.length && !error && <EmptyState title="No swaps yet" text="Find a student whose skills complement yours and send a request." link="/matches" label="Find a match" />}
    </main>
  );
}

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/users/me").then(({ data }) => setProfile(data.data.user)).catch((requestError) => setError(messageFrom(requestError)));
  }, []);
  return (
    <main className="page">
      <PageTitle eyebrow="YOUR PROFILE" title="Your learning profile" text="This is what helps other students find a great exchange with you." />
      {error && <ErrorBanner message={error} />}
      {profile && <section className="panel profile-card">
        <span className="avatar avatar-indigo avatar-large">{profile.name.slice(0, 1).toUpperCase()}</span>
        <h2>{profile.name}</h2><p>{profile.bio || "Add a short bio on the skills page."}</p>
        <p className="rating-summary">{profile.rating.average ? `★ ${profile.rating.average} / 5` : "No reviews yet"} · {profile.rating.count} review{profile.rating.count === 1 ? "" : "s"}</p>
        <SkillSelection label="Skills I know" skills={profile.skillsKnown} color="teal" />
        <SkillSelection label="Skills I want to learn" skills={profile.skillsWanted} color="amber" />
        <Link className="button button-primary" to="/skills">Edit skills and bio</Link>
        <UserReviews userId={profile.id} />
      </section>}
    </main>
  );
}

function UserReviews({ userId }) {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get(`/users/${userId}/reviews`)
      .then(({ data }) => setReviews(data.data.reviews))
      .catch((requestError) => setError(messageFrom(requestError)));
  }, [userId]);
  return (
    <div className="profile-reviews">
      <h3>Reviews</h3>
      {error && <p className="error-text">{error}</p>}
      {reviews.map((review) => <article className="review-item" key={review._id}><b>{review.reviewer?.name || "Student"} · {"★".repeat(review.rating)}</b><p>{review.comment}</p></article>)}
      {!reviews.length && <p className="muted">Completed swaps can leave a review here.</p>}
    </div>
  );
}

function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setNotes((await api.get("/notes")).data.data.notes); }
    catch (requestError) { setError(messageFrom(requestError)); }
  }
  useEffect(() => { load(); }, []);

  async function upload(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      await api.post(`/notes?title=${encodeURIComponent(title)}`, file, {
        headers: { "Content-Type": "application/pdf" }
      });
      setTitle("");
      setFile(null);
      event.target.reset();
      await load();
    } catch (requestError) { setError(messageFrom(requestError)); }
    finally { setBusy(false); }
  }

  async function download(note) {
    try {
      const { data } = await api.get(`/notes/${note.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${note.title.replace(/[^a-z0-9-_ ]/gi, "").slice(0, 60) || "skill-note"}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) { setError(messageFrom(requestError)); }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="LEARNING RESOURCES" title="Your notes library" text="Share class notes and keep your learning resources in one place. PDF only, up to 5 MB." />
      {error && <ErrorBanner message={error} />}
      <section className="panel upload-panel">
        <h2>Upload a PDF note</h2>
        <form className="upload-form" onSubmit={upload}>
          <label>Note title<input required maxLength="100" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label>Choose PDF<input required type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files[0])} /></label>
          <button className="button button-primary" disabled={busy}>{busy ? "Uploading…" : "Upload note"}</button>
        </form>
      </section>
      <div className="note-list">
        {notes.map((note) => <article className="panel note-row" key={note.id}><span className="pdf-icon">PDF</span><div><b>{note.title}</b><small>{(note.size / 1024).toFixed(0)} KB · {new Date(note.createdAt).toLocaleDateString()}</small></div><button className="button button-light" onClick={() => download(note)}>Download</button></article>)}
        {!notes.length && <p className="muted">Your uploaded notes will show up here.</p>}
      </div>
    </main>
  );
}

function RoadmapPage() {
  const [goal, setGoal] = useState("");
  const [skills, setSkills] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSkills([]);
    try {
      const { data } = await api.post("/roadmaps", { goal });
      setSkills(data.data.skills);
    } catch (requestError) { setError(messageFrom(requestError)); }
    finally { setBusy(false); }
  }
  return (
    <main className="page">
      <PageTitle eyebrow="YOUR AI LEARNING GUIDE" title="Turn a goal into a roadmap" text="Tell Gemini what you want to accomplish. Get an ordered list of skills to learn along the way." />
      <section className="panel roadmap-panel">
        <form className="roadmap-form" onSubmit={submit}>
          <label>What do you want to learn?<textarea required minLength="5" maxLength="300" rows="3" placeholder="For example: I want to build a simple portfolio website…" value={goal} onChange={(event) => setGoal(event.target.value)} /></label>
          {error && <ErrorBanner message={error} />}
          <button className="button button-primary" disabled={busy}>{busy ? "Planning your path…" : "Create my roadmap"}</button>
        </form>
      </section>
      {!!skills.length && <section className="roadmap-results"><h2>Your skill path</h2><ol className="roadmap-list">{skills.map((skill, index) => <li className="panel" key={`${skill.name}-${index}`}><span className="roadmap-number">{String(index + 1).padStart(2, "0")}</span><div><h3>{skill.name}</h3><p>{skill.reason}</p></div></li>)}</ol></section>}
    </main>
  );
}

function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [csv, setCsv] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const [statsResponse, usersResponse, swapsResponse] = await Promise.all([
        api.get("/admin/stats"), api.get("/admin/users?limit=30"), api.get("/admin/swaps?status=pending")
      ]);
      setStats(statsResponse.data.data);
      setUsers(usersResponse.data.data.users);
      setSwaps(swapsResponse.data.data.swaps);
      setError("");
    } catch (requestError) { setError(messageFrom(requestError)); }
  }
  useEffect(() => { load(); }, []);

  async function changeUser(user, patch) {
    try {
      await api.patch(`/admin/users/${user._id || user.id}`, patch);
      await load();
      setNotice("User updated.");
    } catch (requestError) { setError(messageFrom(requestError)); }
  }

  async function importCsv(event) {
    event.preventDefault();
    if (!csv) return;
    try {
      const { data } = await api.post("/skills/import/csv", csv, { headers: { "Content-Type": "text/csv" } });
      setNotice(`${data.data.skillsAdded} skills imported.`);
      setCsv(null);
      event.target.reset();
    } catch (requestError) { setError(messageFrom(requestError)); }
  }

  async function rejectSwap(swap) {
    try { await api.patch(`/admin/swaps/${swap._id || swap.id}`, { status: "rejected" }); await load(); }
    catch (requestError) { setError(messageFrom(requestError)); }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="ADMINISTRATION" title="Community controls" text="Manage student accounts, review swap posts, import skills, and keep an eye on activity." />
      {error && <ErrorBanner message={error} />}
      {notice && <p className="success-text">{notice}</p>}
      {stats && <div className="stat-grid admin-stats"><StatCard label="Total students" value={stats.userCount} icon="♙" color="indigo" /><StatCard label="Reviews" value={stats.reviewCount} icon="★" color="amber" /><StatCard label="PDF notes" value={stats.noteCount} icon="▤" color="teal" /></div>}
      <section className="panel">
        <h2>Manage students</h2>
        <div className="admin-table">
          {users.map((student) => <div className="admin-user-row" key={student._id || student.id}>
            <div><b>{student.name}</b><small>{student.email}</small></div>
            <select aria-label={`Role for ${student.name}`} value={student.role} onChange={(event) => changeUser(student, { role: event.target.value })}><option value="student">Student</option><option value="admin">Admin</option></select>
            <button className="button button-light" onClick={() => changeUser(student, { isActive: !student.isActive })}>{student.isActive ? "Deactivate" : "Reactivate"}</button>
          </div>)}
        </div>
      </section>
      <section className="panel admin-section">
        <h2>Import skill list</h2>
        <p className="muted">CSV headers should be <code>category,skill</code>. Existing entries are skipped.</p>
        <form className="upload-form" onSubmit={importCsv}><input type="file" accept=".csv,text/csv" required onChange={(event) => setCsv(event.target.files[0])} /><button className="button button-primary">Import CSV</button></form>
      </section>
      <section className="panel admin-section">
        <h2>Pending swap posts</h2>
        {swaps.map((swap) => <div className="admin-user-row" key={swap._id}><div><b>{swap.fromUser?.name} ↔ {swap.toUser?.name}</b><small>{swap.status} · {new Date(swap.createdAt).toLocaleDateString()}</small></div><button className="button button-light" onClick={() => rejectSwap(swap)}>Moderate / reject</button></div>)}
        {!swaps.length && <p className="muted">No pending posts to review.</p>}
      </section>
    </main>
  );
}

function PageTitle({ eyebrow, title, text }) {
  return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div>;
}

function StatCard({ label, value, icon, color }) {
  return <article className={`panel stat-card stat-${color}`}><span className="stat-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong></div></article>;
}

function ErrorBanner({ message }) {
  return <p className="error-banner" role="alert">{message}</p>;
}

function EmptyState({ title, text, link, label }) {
  return <section className="empty-state"><span>✦</span><h2>{title}</h2><p>{text}</p><Link className="button button-primary" to={link}>{label}</Link></section>;
}

export default App;
