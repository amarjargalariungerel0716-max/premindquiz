import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PreMindBuddy } from './CuteMascots';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Системийн түр алдаа гарлаа.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('PreMindQuiz ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EDF3F1] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border-2 border-[#D2DEDA] shadow-[0_8px_0_#D2DEDA] rounded-3xl p-7 text-center space-y-4">
            <PreMindBuddy mood="teach" className="w-20 h-20 mx-auto" />
            <h1 className="text-xl font-extrabold text-[#10202A]">
              Уучлаарай, түр саатал гарлаа
            </h1>
            <p className="text-sm text-[#4A5F6B] break-words">
              Хуудсаа дахин ачаалаад үзнэ үү. Хэрэв давтагдвал 94705304 дугаараар холбогдоорой.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-extrabold text-white bg-[#0B8F7F] hover:bg-[#09786A] rounded-2xl shadow-[0_3px_0_#075E54] cursor-pointer"
            >
              Дахин ачаалах
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
