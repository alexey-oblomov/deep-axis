import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  resetKey: string
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Ошибка экрана', error, info.componentStack)
  }

  override componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (previous.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  private retry = () => {
    this.setState({ error: null })
  }

  private goHome = () => {
    this.setState({ error: null })
    window.location.hash = '#/'
  }

  override render() {
    if (!this.state.error) return this.props.children
    return (
      <section className="error-panel" role="alert">
        <p className="label">Сбой читателя</p>
        <h1 id="page-title" tabIndex={-1}>
          Экран не открылся
        </h1>
        <p className="error-panel__reason">
          Причина: {this.state.error.message || 'неизвестная ошибка'}.
        </p>
        <div className="error-panel__actions">
          <button type="button" className="button" onClick={this.retry}>
            Повторить
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => window.location.reload()}
          >
            Перезагрузить страницу
          </button>
          <button type="button" className="button button--ghost" onClick={this.goHome}>
            На главную
          </button>
        </div>
      </section>
    )
  }
}
