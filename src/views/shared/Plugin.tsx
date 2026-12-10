import React, { Suspense } from "react";
import { withErrorBoundary } from "react-error-boundary";
import { capture as captureException } from "../../errorHandler";
import { useApi } from "../../hooks";
import { API } from "../../plugins";
import Crashed from "./Crashed";

type Props = {
  id: string;
  component: React.ComponentType<API<any, any>>;
};

const Plugin: React.FC<Props> = ({ id, component: Component }) => {
  // Create plugin API
  const api = useApi(id);

  // Plugin components are code-split; render nothing until the chunk arrives
  // (local extension files, so this is a few milliseconds).
  return (
    <Suspense fallback={null}>
      <Component {...api} />
    </Suspense>
  );
};

export default withErrorBoundary(Plugin, {
  FallbackComponent: Crashed,
  onError: captureException,
});
