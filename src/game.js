export const game = {
  mode: 'title',
  modal: null,
  place: null,
  note: '',
  confirm: null,
  path: null,
  anim: 0,
  cam: { x: 0, y: 0 },
  draft: null,
  row: 0,
  nameOn: true,
  saveTimer: 0,
  titlePick: 0,
};

export let state = null;

export function setState(next) {
  state = next;
}
