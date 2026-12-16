import type {MouseEvent} from 'react';
import {useNavigate, type NavigateFunction} from 'react-router';

export function navigateWithViewTransition(navigate: NavigateFunction, href: string) {
  navigate(href);
}

// Lets a plain <a href> (such as Glaze's CardLink) navigate inside the app
// without a full reload, while keeping cmd/ctrl-click for a new tab.
// View transitions run centrally in ViewTransitionRouter on pathname changes.
export function useNavLink() {
  const navigate = useNavigate();
  return (href: string, opts?: {viewTransition?: boolean; before?: (e: MouseEvent<HTMLAnchorElement>) => void}) => ({
    href,
    onClick: (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opts?.before?.(e);
      navigate(href);
    },
  });
}
