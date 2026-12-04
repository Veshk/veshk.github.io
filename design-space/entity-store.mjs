import {validateCustomEntities} from './workshop-model.mjs?v=20261204-4';

const key='vesh.design-space.entities.v1';
// Only validated entity definitions are stored: never card text, photos or drafts.
export function readEntityCatalog(storage) {
  try{return validateCustomEntities(JSON.parse(storage.getItem(key)||'[]'));}catch{return [];}
}
export function writeEntityCatalog(storage,items) {
  const safe=validateCustomEntities(items);
  try{storage.setItem(key,JSON.stringify(safe));return true;}catch{return false;}
}
