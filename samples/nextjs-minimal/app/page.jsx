"use client";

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
      <section className="hero">
        <span className="pill">React Live Edit + Next.js</span>
        <h1>SyncTeX-style live source editing</h1>
        <p>
          This demo mirrors the Vite/Webpack showcase while running through a
          custom Next.js server that exposes live-edit update and
          source-location routes.
        </p>
        <div className="hero-actions">
          <span>Cmd/Ctrl + Click: open source</span>
          <span>Drag blocks to reorder safely</span>
          <span>Edit and sync JSX from the browser</span>
        </div>
      </section>

      <section className="grid">
        <article className="panel panel-main">
          <h2>Live Editing Surface</h2>
          <p>
            Edit text directly, tweak styles and classes, change tags, and
            duplicate nodes. All updates are written back into source.
          </p>
          <p>
            Next.js fast refresh keeps the experience immediate while preserving
            source authority.
          </p>
          <p>
            Custom components are draggable as whole instances, and drops near
            them resolve as sibling moves.
          </p>
        </article>

        <aside className="panel panel-side">
          <h2>Try This</h2>
          <ol>
            <li>Edit this copy and inspect file changes.</li>
            <li>Cmd/Ctrl click any card title.</li>
            <li>Drag timeline cards between sections.</li>
            <li>Change image source from the image UI.</li>
          </ol>
        </aside>
      </section>

      <section className="cards">
        <FeatureCard kicker="Component" title="Atomic component drag">
          Dragging this card moves the component wrapper, not internal content
          nodes.
        </FeatureCard>
        <FeatureCard kicker="Component" title="Reliable source mapping">
          Every editable region has location metadata for accurate file updates.
        </FeatureCard>
        <TeamQuote name="Next.js Sample" role="App Router">
          “Browser edits stay deterministic because source always remains the
          truth.”
        </TeamQuote>
      </section>

      <section className="cards">
        <MilestoneCard year="Step 1" title="Edit in context">
          Iterate copy and structure where you see it, not in a detached editor
          pane.
        </MilestoneCard>
        <MilestoneCard year="Step 2" title="Sync to files">
          Live edit writes AST-safe JSX updates with style/class/attribute
          support.
        </MilestoneCard>
        <MilestoneCard year="Step 3" title="Reorder with confidence">
          Component boundaries are respected so recursion hazards are avoided.
        </MilestoneCard>
      </section>

      <section className="panel media-strip">
        <img
          src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=80"
          alt="Laptop and architecture diagram"
        />

        <div>
          <h2>Image controls</h2>
          <p>
            Use the inline image controls to update source URL, classes, and
            styles in source JSX.
          </p>
          <p>
            The same controls work across frameworks because runtime behavior is
            shared.
          </p>
        </div>
      </section>

      <section className="panel lane">
        <h2>Drag-and-drop lane</h2>
        <div>Drag me around to test non-component row movement.</div>
        <FeatureCard kicker="Lane" title="Protected custom component target">
          Dropping any other element on this card inserts before or after this
          card.
        </FeatureCard>
        <div>Use duplicate/remove actions to test structural updates.</div>
      </section>
    </main>
  );
}
