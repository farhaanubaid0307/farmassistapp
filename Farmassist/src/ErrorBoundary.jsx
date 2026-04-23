import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Caught error:', error);
    console.error('[ErrorBoundary] Error Info:', errorInfo);
    
    this.setState({
      error,
      errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-primary-50 p-4 sm:p-6 flex items-center justify-center">
          <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg p-6 border-l-4 border-danger-500">
            <h2 className="text-xl sm:text-2xl font-bold text-danger-800 mb-3">
              ⚠️ {this.state.error?.message || 'Something went wrong'}
            </h2>
            <p className="text-sm sm:text-base text-gray-700 mb-4">
              An unexpected error occurred. Please refresh the page to try again.
            </p>
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details className="mt-4 text-xs text-gray-600 bg-gray-50 p-3 rounded border border-gray-200 overflow-auto max-h-48">
                <summary className="font-semibold cursor-pointer mb-2">Error details</summary>
                <pre className="whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
              </details>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-4 w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// OnboardingErrorBoundary with page and farm context
export class OnboardingErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[OnboardingErrorBoundary] Caught error:', error);
    console.error('[OnboardingErrorBoundary] Error Info:', errorInfo);
    
    // Enhanced context logging
    if (this.props.page) {
      console.error('[OnboardingErrorBoundary] Current page:', this.props.page);
    }
    
    if (this.props.farm) {
      console.error('[OnboardingErrorBoundary] Farm context:', {
        hasCoordinates: !!this.props.farm.coordinates,
        hasCrops: !!this.props.farm.crops && this.props.farm.crops.length > 0,
        cropsCount: this.props.farm.crops?.length || 0,
        hasRegion: !!this.props.farm.region,
        hasSoil: !!this.props.farm.soil
      });
    }

    this.setState({
      error,
      errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-primary-50 p-4 sm:p-6 flex items-center justify-center">
          <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg p-6 border-l-4 border-danger-500">
            <h2 className="text-xl sm:text-2xl font-bold text-danger-800 mb-3">
              ⚠️ Setup Error
            </h2>
            <p className="text-sm sm:text-base text-gray-700 mb-4">
              An error occurred during farm setup. Please refresh the page to try again.
            </p>
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details className="mt-4 text-xs text-gray-600 bg-gray-50 p-3 rounded border border-gray-200 overflow-auto max-h-48">
                <summary className="font-semibold cursor-pointer mb-2">Error details</summary>
                <pre className="whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
              </details>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-4 w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
