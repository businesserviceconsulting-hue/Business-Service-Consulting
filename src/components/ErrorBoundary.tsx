import React from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Fallback customizado opcional */
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log para console + (futuramente) Sentry
    console.error("[ErrorBoundary]", error, errorInfo);

    // Exemplo de integração futura:
    // Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return <>{this.props.fallback}</>;
    }

    return (
      <div className="min-h-screen bg-[#070b12] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6">

          <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <AlertTriangle size={28} className="text-red-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Algo correu mal
            </h1>
            <p className="text-sm text-white/40 leading-relaxed">
              A aplicação encontrou um erro inesperado. Pode tentar
              recarregar a página ou voltar ao início.
            </p>
          </div>

          {import.meta.env.DEV && this.state.error && (
            <pre className="text-left text-[10px] text-red-300/70 bg-red-500/5 border border-red-500/10 rounded-xl p-4 overflow-auto max-h-40">
              {this.state.error.message}
            </pre>
          )}

          <div className="flex gap-3 justify-center">
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium transition"
            >
              <RefreshCw size={15} />
              Recarregar
            </button>

            <button
              onClick={this.handleGoHome}
              className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-white/70 text-sm font-medium transition"
            >
              Ir para o início
            </button>
          </div>
        </div>
      </div>
    );
  }
}