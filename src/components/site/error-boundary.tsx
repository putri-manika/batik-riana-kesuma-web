import {Component, type ErrorInfo, type ReactNode} from 'react';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {readStoredLocale} from '@/lib/i18n/locale';

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

const copy = {
  id: {
    heading: 'Terjadi gangguan pada halaman ini',
    text: 'Muat ulang halaman atau kembali ke beranda untuk melanjutkan.',
    reload: 'Muat ulang halaman',
    home: 'Kembali ke beranda',
  },
  en: {
    heading: 'Something went wrong on this page',
    text: 'Reload the page or return home to continue.',
    reload: 'Reload page',
    home: 'Back to home',
  },
} as const;

export class ErrorBoundary extends Component<Props, State> {
  state: State = {hasError: false};

  static getDerivedStateFromError(): State {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const text = copy[readStoredLocale()];
    return <div className="mx-auto max-w-xl px-4 py-16">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{text.heading}</EmptyTitle>
          <EmptyDescription>{text.text}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-wrap justify-center gap-2">
            <Button render={<a href="/"/>} nativeButton={false} variant="secondary" size="sm">{text.home}</Button>
            <Button size="sm" onClick={() => window.location.reload()}>{text.reload}</Button>
          </div>
        </EmptyContent>
      </Empty>
    </div>;
  }
}
