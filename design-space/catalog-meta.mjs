// Last approved content refresh, not the UI build or page visit date.
export const catalogUpdated=Object.freeze({colors:'2026-12-09',icons:'2026-12-09',logos:'2026-12-07',fonts:'2026-12-07'});
export function catalogDate(type){const iso=Object.hasOwn(catalogUpdated,type)?catalogUpdated[type]:null;if(!iso)return null;const [year,month,day]=iso.split('-');return {iso,label:day+'.'+month+'.'+year};}
