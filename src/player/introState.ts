/** 등장 연출 상태 — 연출 중엔 Player가 움직이지 않아요 */
export const intro = {
  playing: true,
  /** 바뀌면 연출을 처음부터 다시 재생해요 */
  version: 0,
  replay() {
    this.playing = true
    this.version++
  },
}
