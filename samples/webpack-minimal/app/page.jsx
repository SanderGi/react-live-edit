import React from "react";

function Component() {
  return (
    <div>
      <p>
        This is a component, editing <b>one, edits the other!</b>
      </p>
    </div>
  );
}

export default function Page() {
  return (
    <div>
      <h1>hello there!</h1>

      <p style={{ background: "cyan" }}>This of course syncs to the browser!</p>

      <Component></Component>
      <Component></Component>

      <p></p>
      <img
        style={{ maxWidth: "100vw" }}
        src="https://sandergi.com/images/profile.jpg"
      />

      <img
        style={{ maxWidth: "100%" }}
        src="https://sandergi.com/images/KoelLabsBanner.png"
      />

      <h3 data-react-live-editable>Pancakes are very cool!!</h3>
    </div>
  );
}
