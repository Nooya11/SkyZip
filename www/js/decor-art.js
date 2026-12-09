// 꾸미기 템 그림. 하늘냥이 선 그림과 어울리게 짙은 갈색 선 + 바랜 파스텔 면.
const S = 'stroke="#38332C" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

export const ART = {
  zabuton: svg('0 0 100 56', `
    <path ${S} fill="#D9958F" d="M10 22Q8 10 22 9L78 7Q92 8 91 20L93 38Q93 50 80 50L20 51Q7 50 8 38Z"/>
    <path stroke="#F3E2D6" stroke-width="1.6" stroke-dasharray="4 4" fill="none" d="M17 18Q16 14 23 14L77 13Q85 14 85 19L86 38Q86 44 79 44L21 45Q14 45 14 38Z"/>
    <circle ${S} fill="#F0C37A" cx="50" cy="29" r="4"/>
    <path ${S} fill="none" d="M9 12l-5-5M91 11l5-5M8 47l-5 5M92 47l5 5"/>`),

  yarn: svg('0 0 100 80', `
    <path ${S} fill="none" d="M62 60Q78 72 96 64"/>
    <circle ${S} fill="#9DBEDC" cx="40" cy="42" r="30"/>
    <path stroke="#38332C" stroke-width="1.8" fill="none" d="M16 30Q40 22 64 36M12 46Q38 38 68 52M22 64Q44 52 66 26M30 16Q46 40 40 72"/>`),

  watermelon: svg('0 0 100 70', `
    <path ${S} fill="#7FA36B" d="M6 18Q50 86 94 18Z"/>
    <path fill="#F4EFDC" d="M12 20Q50 76 88 20Z"/>
    <path ${S} fill="#E57A72" d="M16 18Q50 68 84 18Z"/>
    <g fill="#38332C"><ellipse cx="38" cy="28" rx="2" ry="3"/><ellipse cx="52" cy="38" rx="2" ry="3"/><ellipse cx="64" cy="26" rx="2" ry="3"/><ellipse cx="48" cy="24" rx="2" ry="3"/></g>`),

  katori: svg('0 0 100 90', `
    <path stroke="#9E978C" stroke-width="2" fill="none" opacity=".7" d="M50 40Q42 30 52 22Q60 14 52 4"/>
    <ellipse ${S} fill="#C9C2B4" cx="50" cy="70" rx="42" ry="14"/>
    <path ${S} fill="none" stroke="#5E8A57" stroke-width="5" d="M50 64m-4 0a4 3 0 1 1 8 0a9 6 0 1 1-17 0a15 9 0 1 1 30 0a21 12 0 1 1-42 0"/>
    <circle fill="#E9874E" cx="51" cy="44" r="3"/>`),

  sunflower: svg('0 0 70 120', `
    <path ${S} fill="none" d="M35 52V118"/>
    <path ${S} fill="#8DB073" d="M35 90Q14 76 10 88Q22 98 35 92ZM35 76Q56 62 60 74Q48 84 35 78Z"/>
    <g ${S} fill="#F1C64E">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
      `<ellipse cx="35" cy="14" rx="8" ry="14" transform="rotate(${a} 35 32)"/>`).join('')}</g>
    <circle ${S} fill="#8A5A3B" cx="35" cy="32" r="12"/>
    <g fill="#5E3B26"><circle cx="31" cy="29" r="1.6"/><circle cx="38" cy="30" r="1.6"/><circle cx="34" cy="36" r="1.6"/></g>`),

  box: svg('0 0 110 90', `
    <path ${S} fill="#C99F6E" d="M14 34L4 18L40 22L46 36Z"/>
    <path ${S} fill="#C99F6E" d="M96 34L106 18L72 22L66 36Z"/>
    <path ${S} fill="#E0BC8C" d="M14 34H96V84H14Z"/>
    <path ${S} fill="#B88E5E" d="M14 34L30 26H80L96 34Z"/>
    <path stroke="#38332C" stroke-width="1.6" fill="none" d="M40 56h30M44 62h22"/>
    <text x="55" y="76" font-size="9" text-anchor="middle" fill="#7A5B3A" font-family="sans-serif">FRAGILE</text>`),

  furin: svg('0 0 60 130', `
    <path ${S} fill="none" d="M30 0V16"/>
    <path ${S} fill="#DDEBF2" fill-opacity=".85" d="M12 44Q12 16 30 16Q48 16 48 44Z"/>
    <path fill="#E26A5C" d="M18 34q4-6 8 0t8 0" stroke="#E26A5C" stroke-width="3" stroke-linecap="round"/>
    <path ${S} fill="none" d="M30 44V70"/>
    <path ${S} fill="#F6E3A8" d="M22 70H38L40 120H20Z"/>
    <path stroke="#C08E4A" stroke-width="1.4" d="M26 82v28M33 84v22"/>`),

  lights: svg('0 0 400 50', `
    <path ${S} fill="none" d="M0 6Q100 40 200 10Q300 40 400 6"/>
    ${[[22, 15], [62, 26], [104, 30], [146, 24], [186, 13], [224, 15], [262, 26], [302, 30], [344, 24], [382, 12]].map(([x, y], i) =>
      `<path ${S} stroke-width="1.6" fill="${['#F3D48B', '#F2A9A0', '#A9CBE8', '#F7EFD8'][i % 4]}"
        d="M${x} ${y + 3}l3 6 6 1-4.5 4 1 6.5-5.5-3-5.5 3 1-6.5-4.5-4 6-1z"/>`).join('')}`),

  postbox: svg('0 0 60 120', `
    <path ${S} fill="#C9483E" d="M10 30Q10 6 30 6Q50 6 50 30V108H10Z"/>
    <path ${S} fill="#38332C" d="M18 36H42V42H18Z"/>
    <path ${S} fill="#F6F1E6" d="M20 56H40V68H20Z"/>
    <path stroke="#C9483E" stroke-width="2" d="M24 62h12M30 58v8"/>
    <path ${S} fill="#9E978C" d="M6 108H54V116H6Z"/>`),

  busstop: svg('0 0 60 150', `
    <path ${S} fill="#9E978C" d="M10 136H50L54 146H6Z"/>
    <path ${S} fill="#B9B4AA" d="M27 50H33V136H27Z"/>
    <circle ${S} fill="#F6F1E6" cx="30" cy="30" r="24"/>
    <circle stroke="#C9483E" stroke-width="5" fill="none" cx="30" cy="30" r="18"/>
    <path fill="#2F5E8C" d="M20 26H40V34H20Z"/>
    <path ${S} fill="#F6F1E6" d="M20 76H40V104H20Z"/>
    <path stroke="#38332C" stroke-width="1.4" d="M24 84h12M24 90h12M24 96h8"/>`),

  toro: svg('0 0 70 130', `
    <path ${S} fill="#BDB7AB" d="M14 116H56L60 126H10Z"/>
    <path ${S} fill="#C9C3B7" d="M26 74H44V116H26Z"/>
    <path ${S} fill="#BDB7AB" d="M16 66H54V74H16Z"/>
    <path ${S} fill="#D3CDC2" d="M20 40H50V66H20Z"/>
    <path ${S} fill="#F7DE97" d="M28 46H42V60H28Z"/>
    <path ${S} fill="#BDB7AB" d="M4 40Q35 22 66 40Z"/>
    <path ${S} fill="#C9C3B7" d="M30 18Q35 10 40 18V26H30Z"/>
    <path fill="#8DB073" opacity=".7" d="M16 116q4-10 10-4q-2 4-10 4ZM48 74q6-6 8 2z"/>`),

  vending: svg('0 0 80 140', `
    <path ${S} fill="#E8EEF2" d="M6 6H74V132H6Z"/>
    <path ${S} fill="#F7FBFC" d="M12 12H68V70H12Z"/>
    ${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) =>
      `<rect ${S} stroke-width="1.4" x="${16 + c * 13}" y="${16 + r * 18}" width="9" height="13" rx="2"
        fill="${['#E57A72', '#9DBEDC', '#F3D48B', '#8DB073', '#C9A4D8', '#F2A9A0'][(r * 4 + c) % 6]}"/>`).join('')).join('')}
    <path ${S} fill="#4A6E92" d="M12 76H50V88H12Z"/>
    <path ${S} fill="#38332C" d="M56 76H68V96H56Z"/>
    <path ${S} fill="#2B2723" d="M14 106H66V122H14Z"/>
    <path stroke="#F3D48B" stroke-width="2" d="M60 82v8"/>`),
};
