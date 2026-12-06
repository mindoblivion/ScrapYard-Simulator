export interface InputMutableState {
  moveX: number; // -1 left .. +1 right
  moveY: number; // -1 backward .. +1 forward
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  keyForward: boolean;
  keyBackward: boolean;
  keyLeft: boolean;
  keyRight: boolean;
  // Forklift specific controls
  forkRaise: boolean;
  forkLower: boolean;
  mastTiltFwd: boolean;
  mastTiltBack: boolean;
  brake: boolean;
}

export const inputState: InputMutableState = {
  moveX: 0,
  moveY: 0,
  lookDeltaX: 0,
  lookDeltaY: 0,
  sprint: false,
  keyForward: false,
  keyBackward: false,
  keyLeft: false,
  keyRight: false,
  forkRaise: false,
  forkLower: false,
  mastTiltFwd: false,
  mastTiltBack: false,
  brake: false,
};

export function resetForkliftInputs(): void {
  inputState.moveX = 0;
  inputState.moveY = 0;
  inputState.forkRaise = false;
  inputState.forkLower = false;
  inputState.mastTiltFwd = false;
  inputState.mastTiltBack = false;
  inputState.brake = false;
}

