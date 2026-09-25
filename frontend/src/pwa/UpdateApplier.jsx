import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyPendingUpdate } from './registerPwa';

// Pages where a surprise reload would lose someone's in-progress work.
const NO_RELOAD_PATHS = [/^\/checkout/, /^\/order-success/, /^\/admin/];

/**
 * Renders nothing. On every page navigation, if a new app version is waiting
 * and we're not on a page where a reload would hurt, switch to it - so
 * updates land automatically, at the moment a page change already happens.
 */
export default function UpdateApplier() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (NO_RELOAD_PATHS.some((re) => re.test(pathname))) return;
    applyPendingUpdate();
  }, [pathname]);

  return null;
}
