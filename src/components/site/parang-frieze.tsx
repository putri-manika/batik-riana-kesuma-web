import {useId} from 'react';

export function ParangFrieze() {
  const id = `parang-${useId().replace(/:/g, '')}`;
  return <div className="parang-frieze" aria-hidden="true">
    <svg width="100%" height="18" className="block size-full">
      <defs>
        <pattern id={id} width="36" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 16 C6 16, 10 2, 18 2 C22 2, 23 6, 19 9 C15 12, 12 16, 18 16 C24 16, 28 2, 36 2" fill="none" stroke="currentColor" strokeWidth="1.35"/>
          <circle cx="9" cy="5.5" r="1.4" fill="currentColor"/>
          <circle cx="27" cy="12.5" r="1.4" fill="currentColor"/>
        </pattern>
      </defs>
      <rect width="100%" height="18" fill={`url(#${id})`}/>
    </svg>
  </div>;
}

export function KawungHeroWeave() {
  const id = `kawung-${useId().replace(/:/g, '')}`;
  return <div className="hero-batik-weave" aria-hidden="true">
    <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" className="size-full">
      <defs>
        <pattern id={id} width="76" height="76" patternUnits="userSpaceOnUse">
          <path d="M38 3 C48 12, 49 27, 38 35 C27 27, 28 12, 38 3 Z" fill="none" stroke="currentColor" strokeWidth="1.15"/>
          <path d="M38 73 C48 64, 49 49, 38 41 C27 49, 28 64, 38 73 Z" fill="none" stroke="currentColor" strokeWidth="1.15"/>
          <path d="M3 38 C12 28, 27 27, 35 38 C27 49, 12 48, 3 38 Z" fill="none" stroke="currentColor" strokeWidth="1.15"/>
          <path d="M73 38 C64 28, 49 27, 41 38 C49 49, 64 48, 73 38 Z" fill="none" stroke="currentColor" strokeWidth="1.15"/>
          <circle cx="38" cy="38" r="2.2" fill="currentColor"/>
          <circle cx="38" cy="19" r="1.2" fill="currentColor"/>
          <circle cx="38" cy="57" r="1.2" fill="currentColor"/>
          <circle cx="19" cy="38" r="1.2" fill="currentColor"/>
          <circle cx="57" cy="38" r="1.2" fill="currentColor"/>
        </pattern>
      </defs>
      <rect width="1200" height="460" fill={`url(#${id})`}/>
    </svg>
  </div>;
}
