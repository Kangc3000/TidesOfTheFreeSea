export interface GamepadButtonLike {
  pressed: boolean;
  value?: number;
}

export interface GamepadLike {
  id: string;
  connected: boolean;
  mapping: string;
  axes: readonly number[];
  buttons: readonly (GamepadButtonLike | undefined)[];
}

export type GamepadsProvider = () => ArrayLike<GamepadLike | null | undefined> | null | undefined;

export interface GamepadFrameState {
  connected: boolean;
  activeThisFrame: boolean;
  steer: -1 | 0 | 1;
  cameraYawDelta: number;
  cameraZoomDelta: number;
  sailUpPressed: boolean;
  sailDownPressed: boolean;
  firePortPressed: boolean;
  fireStarboardPressed: boolean;
  primaryActionPressed: boolean;
  skillPressed: boolean;
  bracePressed: boolean;
  formationPressed: boolean;
  toggleChartPressed: boolean;
  toggleMenuPressed: boolean;
}

export const DEFAULT_STICK_DEADZONE = 0.22;
export const DEFAULT_STICK_CURVE = 1.15;
export const TRIGGER_PRESS_THRESHOLD = 0.35;
export const STEER_STICK_THRESHOLD = 0.12;
export const CAMERA_YAW_RATE_RAD_PER_SEC = 2.2;
export const CAMERA_ZOOM_RATE_UNITS_PER_SEC = 65;

const STANDARD_BUTTON_COUNT = 16;

export const NEUTRAL_GAMEPAD_STATE: Readonly<GamepadFrameState> = Object.freeze({
  connected: false,
  activeThisFrame: false,
  steer: 0,
  cameraYawDelta: 0,
  cameraZoomDelta: 0,
  sailUpPressed: false,
  sailDownPressed: false,
  firePortPressed: false,
  fireStarboardPressed: false,
  primaryActionPressed: false,
  skillPressed: false,
  bracePressed: false,
  formationPressed: false,
  toggleChartPressed: false,
  toggleMenuPressed: false,
});

/**
 * Applies a true radial deadzone (preserving circular diagonal response),
 * rescales magnitude smoothly from 0 at the deadzone edge to 1 at the outer rim,
 * and applies an exponential response curve.
 */
export function applyRadialDeadzone(
  x: number,
  y: number,
  deadzone = DEFAULT_STICK_DEADZONE,
  curve = DEFAULT_STICK_CURVE,
): { x: number; y: number } {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(deadzone) ||
    !Number.isFinite(curve) ||
    deadzone < 0 ||
    deadzone >= 1 ||
    curve <= 0
  ) {
    return { x: 0, y: 0 };
  }

  const mag = Math.hypot(x, y);
  if (mag <= deadzone || mag === 0) {
    return { x: 0, y: 0 };
  }

  const scaled = Math.min((mag - deadzone) / (1 - deadzone), 1);
  const curved = Math.pow(scaled, curve);
  const scale = curved / mag;
  return {
    x: x * scale,
    y: y * scale,
  };
}

function defaultGetGamepads(): ArrayLike<GamepadLike | null | undefined> | null {
  if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
    return navigator.getGamepads();
  }
  return null;
}

function isButtonDown(buttons: readonly (GamepadButtonLike | undefined)[], index: number): boolean {
  const btn = buttons[index];
  if (!btn) return false;
  if (btn.pressed) return true;
  if (typeof btn.value === 'number') {
    const threshold = index === 6 || index === 7 ? TRIGGER_PRESS_THRESHOLD : 0.5;
    return btn.value > threshold;
  }
  return false;
}

export class GamepadPoller {
  private readonly getGamepads: GamepadsProvider;
  private prevButtons: boolean[] = [];
  private activePadId: string | null = null;
  private activePadIndex = -1;

  constructor(getGamepadsProvider: GamepadsProvider = defaultGetGamepads) {
    this.getGamepads = getGamepadsProvider;
  }

  private findFirstStandardPad(): { pad: GamepadLike; index: number } | null {
    const pads = this.getGamepads();
    if (!pads) return null;
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (pad && pad.connected && pad.mapping === 'standard') {
        return { pad, index: i };
      }
    }
    return null;
  }

  public getConnectedName(): string | null {
    const found = this.findFirstStandardPad();
    if (!found) return null;
    return found.pad.id || 'Standard Gamepad';
  }

  public poll(dtSec = 1): GamepadFrameState {
    const found = this.findFirstStandardPad();
    if (!found) {
      this.prevButtons = [];
      this.activePadId = null;
      this.activePadIndex = -1;
      return { ...NEUTRAL_GAMEPAD_STATE };
    }

    const { pad, index } = found;
    if (this.activePadIndex !== index || this.activePadId !== pad.id) {
      this.prevButtons = [];
      this.activePadIndex = index;
      this.activePadId = pad.id;
    }

    const left = applyRadialDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    const right = applyRadialDeadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0);

    const buttonCount = Math.max(STANDARD_BUTTON_COUNT, pad.buttons?.length ?? 0);
    const currButtons: boolean[] = new Array(buttonCount);
    let anyButtonDown = false;
    for (let i = 0; i < buttonCount; i++) {
      const down = isButtonDown(pad.buttons ?? [], i);
      currButtons[i] = down;
      if (down) anyButtonDown = true;
    }

    const justPressed = (btnIndex: number): boolean =>
      Boolean(currButtons[btnIndex]) && !Boolean(this.prevButtons[btnIndex]);

    // Rudder convention in ShipInput: +1 = left (port), -1 = right (starboard)
    const dpadLeft = Boolean(currButtons[14]);
    const dpadRight = Boolean(currButtons[15]);
    let steer: -1 | 0 | 1 = 0;
    if (dpadLeft && !dpadRight) {
      steer = 1;
    } else if (dpadRight && !dpadLeft) {
      steer = -1;
    } else if (left.x <= -STEER_STICK_THRESHOLD) {
      steer = 1;
    } else if (left.x >= STEER_STICK_THRESHOLD) {
      steer = -1;
    }

    const safeDt = Number.isFinite(dtSec) && dtSec >= 0 ? dtSec : 1;
    const cameraYawDelta = right.x === 0 ? 0 : right.x * CAMERA_YAW_RATE_RAD_PER_SEC * safeDt;
    const cameraZoomDelta = right.y === 0 ? 0 : right.y * CAMERA_ZOOM_RATE_UNITS_PER_SEC * safeDt;

    const activeThisFrame =
      left.x !== 0 || left.y !== 0 || right.x !== 0 || right.y !== 0 || anyButtonDown;

    const state: GamepadFrameState = {
      connected: true,
      activeThisFrame,
      steer,
      cameraYawDelta,
      cameraZoomDelta,
      sailUpPressed: justPressed(12),
      sailDownPressed: justPressed(13),
      firePortPressed: justPressed(6) || justPressed(2),
      fireStarboardPressed: justPressed(7) || justPressed(1),
      primaryActionPressed: justPressed(0),
      skillPressed: justPressed(3),
      bracePressed: justPressed(4),
      formationPressed: justPressed(5),
      toggleChartPressed: justPressed(8),
      toggleMenuPressed: justPressed(9),
    };

    this.prevButtons = currButtons;
    return state;
  }
}
