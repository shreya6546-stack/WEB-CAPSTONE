import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container page-shell" style={{ maxWidth: 640 }}>
          <div className="card card-body stack-md">
            <h1 style={{ fontSize: '1.65rem' }}>Unable to render Tripora</h1>
            <p className="text-muted text-sm">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
