/** Decorative climbing wall with a route of holds (from the Main mockup). */
export function WallArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 350 92" preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height: 92, direction: 'ltr' }}>
      <g stroke="#2E333B" strokeWidth="1">
        <line x1="0" y1="30" x2="350" y2="22" /><line x1="0" y1="62" x2="350" y2="54" />
        <line x1="88" y1="0" x2="80" y2="92" /><line x1="176" y1="0" x2="168" y2="92" /><line x1="264" y1="0" x2="256" y2="92" />
      </g>
      <path d="M318 80 C 290 60, 262 70, 236 50 S 180 30, 150 40 S 92 22, 64 16" fill="none" stroke="#F2EFE9" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
      <path d="M310 72c3-7 12-9 17-4s3 14-4 16-16-4-13-12z" fill="#FF8A3D" />
      <path d="M228 42c4-6 13-6 16 0s-1 13-8 13-11-7-8-13z" fill="#FF8A3D" />
      <path d="M142 33c5-5 14-3 15 4s-5 12-11 10-8-9-4-14z" fill="#FF8A3D" />
      <path d="M57 10c5-4 13-1 13 6s-7 10-12 7-5-9-1-13z" fill="#FF8A3D" />
      <path d="M270 20c3-4 9-3 10 1s-3 8-7 7-5-5-3-8z" fill="#3D8BFF" />
      <path d="M110 66c4-4 10-2 10 3s-5 8-9 6-4-6-1-9z" fill="#F5C518" />
      <path d="M196 72c3-3 8-2 8 2s-4 7-7 5-3-5-1-7z" fill="#A66BFF" />
      <path d="M30 60c3-3 8-2 8 2s-4 6-7 5-3-5-1-7z" fill="#3D8BFF" />
      <g fill="#121417"><circle cx="318" cy="76" r="1.8" /><circle cx="236" cy="48" r="1.8" /><circle cx="149" cy="40" r="1.8" /><circle cx="63" cy="16" r="1.8" /></g>
    </svg>
  );
}
