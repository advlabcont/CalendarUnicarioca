import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Erro inesperado na interface."
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F3F5FA] flex items-center justify-center p-6 font-sans">
          <div className="bg-white border border-[#DFE4EE] rounded-2xl shadow-xl max-w-md w-full p-7 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FDECEA] text-[#D0201A] flex items-center justify-center font-extrabold text-xl">
              !
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-[#0A1733]">
                Ocorreu um problema ao carregar a tela
              </h1>
              <p className="text-xs text-[#66728C] leading-relaxed">
                Tente recarregar o aplicativo para restaurar a conexão normalmente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full btn-pill-red text-xs py-3 cursor-pointer"
            >
              Recarregar Aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
