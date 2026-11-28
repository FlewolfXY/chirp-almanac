export const dreamNames = Object.freeze({
  dawn: '晨光', rain: '雨天', moon: '月夜', bloom: '花宴', glass: '琉璃', reverse: '反转梦境'
});
export const dreamName = key => Object.hasOwn(dreamNames, key) ? dreamNames[key] : '';
export function dreamLayer(key) {
  if (!dreamName(key)) return '';
  return '<span class="fp-atmosphere fp-sky-' + key + '" aria-hidden="true"><i></i><i></i><i></i></span>';
}
