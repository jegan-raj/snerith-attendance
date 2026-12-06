export function BuildingDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EAF2FF" /><stop offset="1" stopColor="#7BA3F5" /></linearGradient>
        <linearGradient id="gB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4469DB" /><stop offset="1" stopColor="#18268C" /></linearGradient>
        <pattern id="wn" width="14" height="16" patternUnits="userSpaceOnUse"><path d="M0 .5H14M.5 0V16" stroke="#fff" strokeOpacity=".4" /></pattern>
      </defs>
      <symbol id="bldg" viewBox="0 0 320 380">
        <polygon points="26,206 92,220 92,360 26,360" fill="url(#gB)" /><polygon points="26,206 92,220 92,360 26,360" fill="url(#wn)" />
        <polygon points="82,48 222,80 222,360 82,360" fill="url(#gA)" /><polygon points="82,48 222,80 222,360 82,360" fill="url(#wn)" />
        <polygon points="222,80 304,120 304,360 222,360" fill="url(#gB)" /><polygon points="222,80 304,120 304,360 222,360" fill="url(#wn)" />
        <rect x="0" y="358" width="320" height="22" fill="#0E1A66" opacity=".4" />
      </symbol>
    </svg>
  );
}
export const Art = () => <svg className="art" viewBox="0 0 320 380" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><use href="#bldg" /></svg>;
