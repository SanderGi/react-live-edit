import React from "react";

function FeatureCard({ kicker, title, children }) {
  return (
    <article className="card feature-card">
      <p className="kicker">{kicker}</p>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

function MilestoneCard({ year, title, children }) {
  return (
    <article className="card milestone-card">
      <p className="year">{year}</p>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

function TeamQuote({ name, role, children }) {
  return (
    <blockquote className="card quote-card">
      <p>{children}</p>
      <footer>
        <span>{name}</span>
        <span>{role}</span>
      </footer>
    </blockquote>
  );
}

export default function Page() {
  return (
    <main className="demo-shell">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Sans:wght@400;500;700&display=swap');

        :root {
          --bg-0: #081222;
          --bg-1: #0f1f3a;
          --bg-2: #1f3f63;
          --ink: #f6f8fc;
          --muted: #b2bfd7;
          --line: rgba(162, 188, 228, 0.28);
          --card: rgba(9, 23, 44, 0.66);
          --card-strong: rgba(10, 34, 62, 0.82);
          --brand: #7be0ff;
          --accent: #ffd79d;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: "IBM Plex Sans", "Segoe UI", sans-serif;
          color: var(--ink);
          background:
            radial-gradient(circle at 20% -10%, rgba(123, 224, 255, 0.34), transparent 38%),
            radial-gradient(circle at 88% 22%, rgba(255, 215, 157, 0.26), transparent 44%),
            linear-gradient(150deg, var(--bg-0), var(--bg-1) 52%, var(--bg-2));
          min-height: 100vh;
        }

        .demo-shell {
          max-width: 1160px;
          margin: 0 auto;
          padding: 40px 28px 64px;
          display: grid;
          gap: 22px;
        }

        .hero {
          border: 1px solid var(--line);
          border-radius: 24px;
          padding: 28px;
          background: linear-gradient(145deg, rgba(9, 24, 44, 0.84), rgba(15, 40, 70, 0.74));
          box-shadow: 0 18px 44px rgba(3, 10, 20, 0.36);
          display: grid;
          gap: 12px;
        }

        .pill {
          display: inline-flex;
          width: fit-content;
          font-family: "Space Grotesk", sans-serif;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          font-size: 0.74rem;
          border-radius: 999px;
          padding: 8px 12px;
          background: rgba(123, 224, 255, 0.14);
          border: 1px solid rgba(123, 224, 255, 0.4);
          color: #dff6ff;
        }

        h1, h2, h3 {
          margin: 0;
          font-family: "Space Grotesk", sans-serif;
          line-height: 1.08;
        }

        h1 {
          font-size: clamp(1.9rem, 3.8vw, 3.35rem);
        }

        h2 {
          font-size: clamp(1.2rem, 2.1vw, 1.7rem);
        }

        p {
          margin: 0;
          color: var(--muted);
          line-height: 1.55;
        }

        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 6px;
        }

        .hero-actions span {
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.26);
          background: rgba(255, 255, 255, 0.06);
          color: #ebf3ff;
          padding: 8px 12px;
          font-size: 0.82rem;
        }

        .grid {
          display: grid;
          gap: 16px;
          grid-template-columns: repeat(12, minmax(0, 1fr));
        }

        .panel {
          background: var(--card);
          border: 1px solid var(--line);
          border-radius: 20px;
          padding: 20px;
          backdrop-filter: blur(4px);
        }

        .panel-main {
          grid-column: span 8;
          display: grid;
          gap: 10px;
        }

        .panel-side {
          grid-column: span 4;
          display: grid;
          gap: 10px;
        }

        .panel-side ol {
          margin: 0;
          padding-left: 18px;
          color: var(--muted);
          display: grid;
          gap: 10px;
          line-height: 1.45;
        }

        .cards {
          display: grid;
          gap: 14px;
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .card {
          padding: 16px;
          border-radius: 16px;
          border: 1px solid var(--line);
          background: var(--card-strong);
          display: grid;
          gap: 8px;
        }

        .kicker,
        .year {
          font-size: 0.76rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #b6d7ff;
        }

        .quote-card p {
          color: #f7fbff;
          font-size: 1rem;
          line-height: 1.6;
        }

        .quote-card footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-size: 0.84rem;
          color: #b6c9e6;
        }

        .media-strip {
          display: grid;
          gap: 14px;
          grid-template-columns: 1.15fr 0.85fr;
        }

        .media-strip img {
          width: 100%;
          height: 260px;
          object-fit: cover;
          border-radius: 14px;
          border: 1px solid var(--line);
        }

        .lane {
          display: grid;
          gap: 10px;
        }

        .lane > div {
          border: 1px dashed rgba(160, 192, 236, 0.4);
          border-radius: 12px;
          padding: 10px 12px;
          background: rgba(255, 255, 255, 0.03);
        }

        @media (max-width: 960px) {
          .panel-main,
          .panel-side {
            grid-column: span 12;
          }

          .cards,
          .media-strip {
            grid-template-columns: 1fr;
          }

          .demo-shell {
            padding: 24px 16px 46px;
          }
        }
      `}</style>

      <section className="hero">
        <span className="pill">React Live Edit + Vite</span>
        <h1>Professional sample for SyncTeX-style live source editing</h1>
        <p>
          This page demonstrates in-browser editing, source synchronization,
          cmd/ctrl-click source jump, duplicate/add/remove controls, and robust
          drag behavior for both native elements and custom components.
        </p>
        <div className="hero-actions">
          <span>Cmd/Ctrl + Click: open source</span>
          <span>Drag blocks to reorder</span>
          <span>Edit text directly in-place</span>
        </div>
      </section>

      <section className="grid">
        <article className="panel panel-main">
          <h2>Inline Editing Surface</h2>
          <p>
            Select any sentence and use the floating controls to change style,
            class, semantic tag, duplicate nodes, or inject a new node right
            after it.
          </p>
          <p>
            These mutations write back to your source files so HMR reflects
            persistent code changes instead of temporary browser-only edits.
          </p>
          <p>
            Try editing this paragraph, then save and inspect the generated JSX
            diff.
          </p>
        </article>

        <aside className="panel panel-side">
          <h2>Try This</h2>
          <ol>
            <li>Edit a heading and confirm source sync.</li>
            <li>Cmd/Ctrl click a card title to jump to code.</li>
            <li>Drag cards and timeline items to reorder.</li>
            <li>Use duplicate/remove on any card block.</li>
          </ol>
        </aside>
      </section>

      <section className="cards">
        <FeatureCard kicker="Component" title="Custom Component Card">
          Dragging this card moves the component instance as an atomic block.
        </FeatureCard>
        <FeatureCard kicker="Component" title="Shared Definition Sync">
          Editing component internals updates the component source definition.
        </FeatureCard>
        <TeamQuote name="Alex Metzger" role="Maintainer">
          “Component wrappers stay draggable while still allowing internal text
          edits.”
        </TeamQuote>
      </section>

      <section className="cards">
        <MilestoneCard year="Step 1" title="Author in browser">
          Type directly into contenteditable nodes and run quick copy updates.
        </MilestoneCard>
        <MilestoneCard year="Step 2" title="Sync back to source">
          Attribute and text updates persist in JSX with mapped source
          locations.
        </MilestoneCard>
        <MilestoneCard year="Step 3" title="Reorder safely">
          Dragging over custom components inserts before/after, never inside.
        </MilestoneCard>
      </section>

      <section className="panel media-strip">
        <img
          src="https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=80"
          alt="Code editor on desk"
        />
        <div>
          <h2>Image Attribute Editing</h2>
          <p>
            Click the image to open source/style/class controls. Updating image
            src and style syncs directly to source attributes.
          </p>
          <p>
            This is useful when rapidly iterating on visual assets while
            preserving compile-time JSX fidelity.
          </p>
        </div>
      </section>

      <section className="panel lane">
        <h2>Drag-and-drop lane</h2>
        <div>Drag me above or below other entries.</div>
        <FeatureCard kicker="Lane" title="Component in lane">
          Other elements dropped on me should land beside me, not nested inside
          me.
        </FeatureCard>
        <div>Duplicate or remove this row with the floating controls.</div>
      </section>
    </main>
  );
}
