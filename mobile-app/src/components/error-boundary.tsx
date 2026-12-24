import React, { Component, type ErrorInfo, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { colors } from './ui'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details intentionally suppressed from production logs.
  }

  private reset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          accessibilityRole="alert"
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
            backgroundColor: colors.bg,
            gap: 12,
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>
            Something went wrong
          </Text>
          <Text style={{ fontSize: 15, color: colors.muted, textAlign: 'center' }}>
            An unexpected error occurred. Tap below to try loading this screen again.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={this.reset}
            style={{
              marginTop: 8,
              backgroundColor: colors.accent,
              paddingHorizontal: 24,
              paddingVertical: 14,
              borderRadius: 16,
            }}
          >
            <Text style={{ fontWeight: '700', fontSize: 15, color: '#fff' }}>Try again</Text>
          </Pressable>
        </View>
      )
    }

    return this.props.children
  }
}
