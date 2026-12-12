const paths={
 invite:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7M3 18l6-6m12 6-6-6"/>',
 book:'<path d="M12 6C9 4 6 3.5 2 4v15c4-.5 7 .1 10 2 3-1.9 6-2.5 10-2V4c-4-.5-7 0-10 2v15M5.3 8l3.5.7m-3.5 3 3.5.7"/><path d="M16 5v7l1.7-1.6L19 12V4" fill="#c39045" stroke-width="1"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
 quiet:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 walk:'<g transform="rotate(20 12 12)"><path d="M4 13C3 10 1 9 3 5c2-4 6-2 6 2v6zM4 16h5v1a2.5 2.5 0 0 1-5 0ZM15 16C15 12 14 9 16 7c3-3 6 1 5 5l-1 4ZM15 19h5v1a2.5 2.5 0 0 1-5 0Z" fill="currentColor" stroke-width=".9"/></g>',
 path:'<path d="M12 2 3 6v10l9 5 9-5V6ZM3 6l9 5 9-5m-9 5v10M8 4l9 5v5"/>',
 pause:'<path stroke-width="3" d="M8 5v14m8-14v14"/>',
 help:'<path d="M8 9a4.2 4.2 0 1 1 6.5 3.2c-1.6 1-2.4 1.4-2.4 3.1M12 19h.1" stroke-width="2.4"/>',
 camera:'<rect x="2" y="6" width="20" height="15" rx="3" fill="#577a69"/><path d="M2 11V9a3 3 0 0 1 3-3h3l1.5-3h5L16 6h3a3 3 0 0 1 3 3v2Z" fill="#e8c17a"/><circle cx="12" cy="13" r="5.5" fill="#f2dca0"/><circle cx="12" cy="13" r="3" fill="#3d7476"/><path d="M10.6 12h.1" stroke="white"/><path d="M18.5 8.5h.3"/>',
 hear:'<path d="M9.4 17V6l10-3v11M9.4 9l10-3" stroke-width="1.9"/><ellipse cx="6.3" cy="17.5" rx="3.4" ry="2.5" transform="rotate(-23 6.3 17.5)" fill="#c99045"/><ellipse cx="16.3" cy="14.5" rx="3.4" ry="2.5" transform="rotate(-23 16.3 14.5)" fill="#c99045"/><path d="M3 4.6h3.4M4.7 3v3.4" stroke="#92723c" stroke-width="1.25"/>',
 bird:'<path d="M2 21c3-5 6-7 8-13a5 5 0 0 1 9.7.3l2.8 2-3.6.6Q18 20 6 18ZM12 11q-2 4-6 6m6 2v2m3-3v3M16 8h.1"/>',
 pin:'<path d="M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13Z"/><circle cx="12" cy="9" r="2.8"/>',
 map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
 star:'<path d="m12 2 3 6.3 7 .8-5 4.7 1.5 7.3L12 18l-6.5 3L7 14l-5-5 7-.7Z"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 leaf:'<path d="M6 19C-1 9 14 7 20 2c2 11-3 20-14 17Zm-3 3Q6 16 15 10"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 focus:'<path d="M2 8V3h6m8 0h6v5m0 8v5h-6m-8 0H2v-5"/><circle cx="12" cy="12" r="4"/>'
}
export const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[k]||''}</svg>`
export const replaceIcons=()=>document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon))
