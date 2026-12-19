import { Component } from 'react';
import ErrorMessage from './ErrorMessage';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      /Failed to fetch dynamically imported module|Importing a module script failed/i.test(
        error?.message || ''
      );
    return {
      hasError: true,
      message: isChunkError
        ? 'A newer version of CineTv+ is available. Please reload to continue.'
        : 'An unexpected error occurred while displaying this page.',
    };
  }

  componentDidCatch(error) {
    console.error('UI ErrorBoundary caught:', error?.message || error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper flex items-center justify-center px-4">
          <ErrorMessage
            message={this.state.message}
            onRetry={() => window.location.reload()}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
