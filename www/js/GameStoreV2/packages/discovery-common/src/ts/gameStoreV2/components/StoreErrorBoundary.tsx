import React from "react";
import { reportError } from "@rbx/core-scripts/sentry";

type TStoreErrorBoundaryProps = {
  children: React.ReactNode;
};

type TStoreErrorBoundaryState = {
  hasError: boolean;
};

/**
 * Hides one part of the Store tab if it crashes, so the rest keeps working, and reports the
 * original error to Sentry so it keeps its type and stack.
 */
export default class StoreErrorBoundary extends React.Component<
  TStoreErrorBoundaryProps,
  TStoreErrorBoundaryState
> {
  constructor(props: TStoreErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): TStoreErrorBoundaryState {
    return { hasError: true };
  }

  // eslint-disable-next-line @typescript-eslint/class-methods-use-this -- React lifecycle method
  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    reportError(error, { componentStack: info.componentStack });
  }

  render(): React.ReactNode {
    const { hasError } = this.state;
    const { children } = this.props;

    if (hasError) {
      return null;
    }

    return children;
  }
}
