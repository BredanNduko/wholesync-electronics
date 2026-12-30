import React from 'react';
import { DEMO_KEY } from './storage';

export function DemoBar() {
  const reset = () => {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem('ws-auth');
    localStorage.removeItem('ws_token');
    window.location.hash = '#/';
    window.location.reload();
  };

  // The empty block leaves room at the end of the page, so the bar never covers the last buttons.
  return (
    <>
      <div className="h-16" aria-hidden="true" />
      <div className="fixed bottom-3 left-3 z-30 flex items-center gap-3 rounded-xl bg-dark-900 px-4 py-2 text-sm text-white shadow-lg lg:left-1/2">
        <span>Demo. Orders stay in this browser.</span>
        <button onClick={reset} className="font-semibold underline underline-offset-2">
          Start over
        </button>
      </div>
    </>
  );
}
