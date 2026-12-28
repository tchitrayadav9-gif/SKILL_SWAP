import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  FileText,
  Repeat,
  Sparkles,
  Users,
  Video
} from "lucide-react";
import { catalogApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";

  useEffect(() => {
    catalogApi.getCategories()
      .then((res) => setCategories(res.data.data.categories || []))
      .catch(() => setCategories([]));
  }, []);

  return (
    <div>
      {/* Hero section (Section 26 exact copy + Indigo-to-Teal gradient) */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-badge">
            <Sparkles size={16} /> 100% Free Peer-to-Peer Student Learning
          </div>
          <h1>Your Skills Can Change Someone&apos;s Future.</h1>
          <p>
            Connect with fellow students, exchange knowledge, discover new skills
            and grow together — completely free.
          </p>
          <div className="hero-actions">
            <Link to={user ? dashboardPath : "/register"} className="btn btn-white">
              Start Learning <ArrowRight size={17} />
            </Link>
            <Link to="/about" className="btn btn-white-outline">
              Explore Skills
            </Link>
          </div>
        </div>
      </section>

      {/* Project Introduction */}
      <section className="container">
        <div className="card" style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ flex: "1 1 420px" }}>
            <h2 className="section-title">Why SkillSwap?</h2>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Every student is good at something and curious to learn something else.
              For example, if you know <strong>Python</strong> and want to learn <strong>React.js</strong>,
              SkillSwap pairs you with a peer who knows React.js and wants to learn Python—no fees,
              just collaborative growth.
            </p>
          </div>
          {!user ? (
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link to="/register" className="btn btn-primary">Create Student Account</Link>
              <Link to="/login" className="btn btn-outline">Sign In</Link>
            </div>
          ) : (
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link to={dashboardPath} className="btn btn-primary">Go to Dashboard</Link>
              {user.role === "student" && (
                <Link to="/matches" className="btn btn-outline">My Matches</Link>
              )}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="container" style={{ paddingTop: 0 }}>
        <h2 className="section-title">How It Works</h2>
        <p className="section-subtitle">Start your first skill exchange in three simple steps.</p>
        <div className="grid grid-3">
          <div className="card card-hover">
            <span className="badge badge-indigo">Step 1</span>
            <h3 style={{ marginTop: "0.75rem" }}>Build Your Skill Profile</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Select the skills you can teach and the skills you want to learn from our catalog.
            </p>
          </div>
          <div className="card card-hover">
            <span className="badge badge-teal">Step 2</span>
            <h3 style={{ marginTop: "0.75rem" }}>Get Matched &amp; Schedule</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              View complementary student matches, send swap requests, and add a Google Meet link.
            </p>
          </div>
          <div className="card card-hover">
            <span className="badge badge-amber">Step 3</span>
            <h3 style={{ marginTop: "0.75rem" }}>Learn, Share &amp; Review</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Complete your session, exchange PDF study notes, and leave verified peer ratings.
            </p>
          </div>
        </div>
      </section>

      {/* Popular Skill Categories */}
      <section className="container" style={{ paddingTop: 0 }}>
        <h2 className="section-title">Popular Skill Categories</h2>
        <p className="section-subtitle">Loaded directly from our SQLite skill catalog.</p>
        <div className="grid grid-4">
          {(categories.length ? categories.slice(0, 8) : [
            { category_id: 1, category_name: "Programming", description: "Python, Java, C++, JavaScript" },
            { category_id: 2, category_name: "Web Development", description: "HTML, CSS, React.js, Node.js" },
            { category_id: 3, category_name: "Artificial Intelligence", description: "Machine Learning & AI" },
            { category_id: 4, category_name: "Database Management", description: "SQL & MongoDB" }
          ]).map((cat) => (
            <div key={cat.category_id} className="card card-hover">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <BookOpen size={18} color="#4F46E5" />
                <strong>{cat.category_name}</strong>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--muted)" }}>
                {cat.description || "Peer-led workshops and study sessions."}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Features & Benefits */}
      <section className="container" style={{ paddingTop: 0 }}>
        <h2 className="section-title">Platform Features &amp; Benefits</h2>
        <p className="section-subtitle">Everything students need for structured peer learning.</p>
        <div className="grid grid-3">
          <div className="card">
            <Repeat size={22} color="#4F46E5" />
            <h3>Smart Skill Matching</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Automatically highlights mutual matches where both students teach and learn.
            </p>
          </div>
          <div className="card">
            <Video size={22} color="#14B8A6" />
            <h3>Google Meet Sessions</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Schedule session dates, durations, and share verified Google Meet links.
            </p>
          </div>
          <div className="card">
            <FileText size={22} color="#F59E0B" />
            <h3>PDF Notes Library</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Upload and download verified PDF study notes up to 5 MB for any skill.
            </p>
          </div>
          <div className="card">
            <Award size={22} color="#16A34A" />
            <h3>Verified Peer Reviews</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Build trust with star ratings unlocked only after both partners finish a swap.
            </p>
          </div>
          <div className="card">
            <Bot size={22} color="#4F46E5" />
            <h3>AI Learning Roadmaps</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Generate step-by-step Gemini AI roadmaps paired with mentors on SkillSwap.
            </p>
          </div>
          <div className="card">
            <Users size={22} color="#14B8A6" />
            <h3>Campus Community</h3>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Discover classmates across departments and academic years for free.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
