"use client";

import { Component, type ReactNode } from "react";

type HelpCenterErrorBoundaryProps = {
	children: ReactNode;
	fallback: ReactNode;
};

type HelpCenterErrorBoundaryState = {
	hasError: boolean;
};

export class HelpCenterErrorBoundary extends Component<
	HelpCenterErrorBoundaryProps,
	HelpCenterErrorBoundaryState
> {
	state: HelpCenterErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): HelpCenterErrorBoundaryState {
		return { hasError: true };
	}

	render() {
		return this.state.hasError ? this.props.fallback : this.props.children;
	}
}
