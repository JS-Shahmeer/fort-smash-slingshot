import { SLING } from '../physics/constants';

export type CameraState = { x: number; y: number; zoom: number };

/** Where the slingshot sits across the screen in the aiming view (fraction of width). */
const SLING_SCREEN_X = 0.2;

const smooth = (current: number, target: number, rate: number, dtMs: number) => current + (target - current) * (1 - Math.exp((-rate * dtMs) / 1000));

/**
 * World ↔ screen mapping and camera behaviour.
 *
 *   screenX = (worldX − x) × zoom
 *   screenY = groundY + (worldY − y) × zoom      (world y is negative above the ground)
 *
 * The camera has a target it eases toward. Game code picks the target (slingshot view, follow the
 * fruit, intro overview); touch input (pan / pinch) takes over for a few seconds.
 */
export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  readonly baseZoom: number;
  readonly minZoom: number;
  readonly maxZoom: number;
  /** Zoom that fits the slingshot and the whole fort on screen: the default aiming view. */
  readonly fitZoom: number;
  /** Zoom used while aiming and following. Starts at fitZoom; pinching changes it and it sticks. */
  preferredZoom: number;
  readonly groundY: number;
  private tx = 0;
  private ty = 0;
  private tzoom = 1;
  private rate = 4;
  private manualUntil = 0;

  constructor(
    readonly W: number,
    readonly H: number,
    readonly levelWidth: number,
    /** Right-most edge of the fort and its top height (world units), used to frame the level. */
    fortRight: number,
    fortTop: number,
  ) {
    this.groundY = H * 0.86;
    this.baseZoom = Math.min(1.3, Math.max(0.5, H / 500));
    this.minZoom = Math.min(this.baseZoom, Math.max(0.3, (W * (1 - SLING_SCREEN_X)) / (levelWidth - SLING.x)));
    this.maxZoom = this.baseZoom * 1.45;
    // Fit slingshot (at SLING_SCREEN_X) … fort's right edge + margin horizontally, and the fort's top below the HUD.
    const fitW = (W * (1 - SLING_SCREEN_X)) / (fortRight + 90 - SLING.x);
    const fitH = (this.groundY - 80) / Math.max(fortTop + 40, SLING.forkHeight + 60);
    this.fitZoom = Math.max(this.minZoom, Math.min(this.baseZoom, fitW, fitH));
    this.preferredZoom = this.fitZoom;
    this.zoom = this.tzoom = this.baseZoom;
  }

  private leftLimitAt(zoom: number) {
    return SLING.x - (this.W * SLING_SCREEN_X) / zoom;
  }

  clampX(x: number, zoom = this.zoom) {
    const min = this.leftLimitAt(zoom);
    const max = Math.max(min, this.levelWidth - this.W / zoom);
    return Math.min(max, Math.max(min, x));
  }

  /** Camera can look up (y < 0) to follow high shots, never below ground level. */
  clampY(y: number) {
    return Math.min(0, Math.max(-1400, y));
  }

  toWorld(sx: number, sy: number) {
    return { x: sx / this.zoom + this.x, y: (sy - this.groundY) / this.zoom + this.y };
  }

  toScreen(wx: number, wy: number) {
    return { x: (wx - this.x) * this.zoom, y: this.groundY + (wy - this.y) * this.zoom };
  }

  get isManual() {
    return Date.now() < this.manualUntil;
  }

  // ------------------------------------------------------------ targets

  /** Aiming view: slingshot near the left edge, at the player's preferred zoom (fits the fort by default). */
  targetSling(rate = 3.2) {
    this.tzoom = this.preferredZoom;
    this.tx = this.clampX(SLING.x - (this.W * SLING_SCREEN_X) / this.tzoom, this.tzoom);
    this.ty = 0;
    this.rate = rate;
  }

  /** Zoomed out to show the whole level. */
  targetOverview(rate = 2.5) {
    this.tzoom = this.minZoom;
    this.tx = this.clampX(-1e9, this.tzoom);
    this.ty = 0;
    this.rate = rate;
  }

  /** Frame a point of interest (e.g. the fort) at the current base zoom. */
  targetLookAt(wx: number, rate = 2.5, zoom = this.preferredZoom) {
    this.tzoom = zoom;
    this.tx = this.clampX(wx - this.W / 2 / this.tzoom, this.tzoom);
    this.ty = 0;
    this.rate = rate;
  }

  /** Keep a moving point ~40% across the screen and comfortably below the top edge. */
  targetFollow(wx: number, wy: number) {
    this.tzoom = this.preferredZoom;
    this.tx = this.clampX(wx - (this.W * 0.4) / this.tzoom, this.tzoom);
    this.ty = this.clampY(Math.min(0, wy + (this.groundY - this.H * 0.28) / this.tzoom));
    this.rate = 5;
  }

  /** Jump straight to the target (no easing). */
  snap() {
    this.x = this.tx;
    this.y = this.ty;
    this.zoom = this.tzoom;
  }

  // ------------------------------------------------------------ touch control

  private panStart = { x: 0, y: 0 };
  private pinchStart = { zoom: 1, wx: 0, wy: 0 };

  beginPan() {
    this.panStart = { x: this.x, y: this.y };
    this.holdManual();
  }

  pan(translationX: number, translationY: number) {
    this.x = this.clampX(this.panStart.x - translationX / this.zoom);
    this.y = this.clampY(this.panStart.y - translationY / this.zoom);
    this.syncTargetsToCurrent();
    this.holdManual();
  }

  beginPinch(focalX: number, focalY: number) {
    const w = this.toWorld(focalX, focalY);
    this.pinchStart = { zoom: this.zoom, wx: w.x, wy: w.y };
    this.holdManual();
  }

  pinch(scale: number, focalX: number, focalY: number) {
    const z = Math.min(this.maxZoom, Math.max(this.minZoom, this.pinchStart.zoom * scale));
    this.zoom = z;
    this.preferredZoom = z;
    this.x = this.clampX(this.pinchStart.wx - focalX / z, z);
    this.y = this.clampY(this.pinchStart.wy - (focalY - this.groundY) / z);
    this.syncTargetsToCurrent();
    this.holdManual();
  }

  private holdManual(ms = 2600) {
    this.manualUntil = Date.now() + ms;
  }

  releaseManual() {
    this.manualUntil = 0;
  }

  private syncTargetsToCurrent() {
    this.tx = this.x;
    this.ty = this.y;
    this.tzoom = this.zoom;
  }

  private shakeAmt = 0;
  /** Screen-shake offset in world units, added on top of x/y when drawing. */
  shakeX = 0;
  shakeY = 0;

  private punchAmt = 0;
  /** Extra zoom factor from a "punch" (1 = none). Applied on output only, like the shake. */
  punchZoom = 1;

  /** Quick zoom-in kick that eases back out, e.g. 0.12 for the final goblin. */
  punch(amount: number) {
    this.punchAmt = Math.max(this.punchAmt, amount);
  }

  /** Kick the camera; `px` is the starting amplitude in screen pixels. */
  shake(px: number) {
    this.shakeAmt = Math.max(this.shakeAmt, px);
  }

  update(dtMs: number) {
    this.punchAmt *= Math.exp(-dtMs / 260);
    if (this.punchAmt < 0.002) this.punchAmt = 0;
    this.punchZoom = 1 + this.punchAmt;
    this.shakeAmt *= Math.exp(-dtMs / 90);
    if (this.shakeAmt < 0.3) this.shakeAmt = 0;
    this.shakeX = ((Math.random() * 2 - 1) * this.shakeAmt) / this.zoom;
    this.shakeY = ((Math.random() * 2 - 1) * this.shakeAmt) / this.zoom;
    if (this.isManual) return;
    this.zoom = smooth(this.zoom, this.tzoom, this.rate, dtMs);
    this.x = this.clampX(smooth(this.x, this.tx, this.rate, dtMs));
    this.y = smooth(this.y, this.ty, this.rate, dtMs);
  }
}
