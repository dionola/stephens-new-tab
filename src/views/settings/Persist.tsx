import React from "react";

/** Ask the browser to keep settings even when it's short on space. */
const Persist: React.FC = () => {
  const [persisted, setPersisted] = React.useState(true); // hidden until known
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    navigator.storage?.persisted().then(setPersisted);
  }, []);

  if (persisted) return null;

  return (
    <p className="plus-hint">
      {error ? (
        "Your browser declined to keep settings permanently."
      ) : (
        <>
          Your browser may clear settings when space runs low.{" "}
          <a
            onClick={() =>
              navigator.storage
                .persist()
                .then((ok) => (ok ? setPersisted(true) : setError(true)))
            }
          >
            Keep them permanently
          </a>
        </>
      )}
    </p>
  );
};

export default Persist;
