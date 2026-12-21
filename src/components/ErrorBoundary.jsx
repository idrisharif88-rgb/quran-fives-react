import React from 'react';
import './ErrorBoundary.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // You can also log the error to an error reporting service
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div className="crash-screen" dir="rtl">
          <h1>عذراً، حدث خطأ ما.</h1>
          <p>نرجو تحديث الصفحة والمحاولة مرة أخرى.</p>
          <button type="button" onClick={() => window.location.reload()}>تحديث الصفحة</button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
