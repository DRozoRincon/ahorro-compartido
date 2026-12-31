import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
    detail: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocurrió un error al conectar con los datos en la nube.';
    let detail = '';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed.error && parsed.error.includes('Quota exceeded')) {
        friendly =
          'Se alcanzó el límite diario gratuito de Firebase Firestore. El cupo se restablece a medianoche (hora del Pacífico).';
      } else if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        friendly =
          'No tienes permiso para realizar esta acción. Verifica que hayas iniciado sesión con la cuenta correcta.';
      }
      if (parsed.operationType || parsed.path) {
        detail = `${parsed.operationType ?? ''} ${parsed.path ?? ''}`.trim();
      }
    } catch {
      // Keep default friendly message
    }

    return { hasError: true, message: friendly, detail };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-light-surface px-page-margin py-gutter-xl">
          <div className="w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <h1 className="font-headline text-title-md text-light-on-surface">
              No pudimos cargar tu información
            </h1>
            <div className="flex flex-col gap-1">
              <p className="font-body text-body-md text-light-on-surface-variant">
                {this.state.message}
              </p>
              {this.state.detail && (
                <p className="font-body text-body-sm text-light-outline tabular-nums">
                  {this.state.detail}
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2 hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="font-body text-label-lg">Reintentar</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
