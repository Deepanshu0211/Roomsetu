"use client"

import React, { Component, type ErrorInfo, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  title?: string
  description?: string
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details intentionally withheld from production console output.
  }

  private handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div
          role="alert"
          className="mx-auto my-12 flex max-w-lg flex-col items-center justify-center rounded-3xl border-2 border-border bg-card p-8 text-center shadow-sm"
        >
          <h2 className="text-2xl font-black text-foreground">
            {this.props.title || "Something went wrong"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {this.props.description ||
              "We hit an unexpected error while rendering this section. Please try again."}
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={this.handleReset}>Try again</Button>
            <Button variant="outline" onClick={() => window.location.assign("/")}>
              Go home
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
