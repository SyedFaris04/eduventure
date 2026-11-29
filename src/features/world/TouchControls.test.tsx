import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { Joystick } from './TouchControls'
import { tapWalks, useMoveMode } from './moveMode'

const touch = (coarse: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: coarse && q.includes('coarse'), addEventListener() {}, removeEventListener() {} }))

describe('moving on a touch screen', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    localStorage.clear()
    useMoveMode.setState({ mode: 'stick' })
    useGame.setState({ stick: { x: 0, y: 0 } })
    touch(true)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('the joystick appears where the thumb lands in the corner, and follows it', () => {
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 1 })
    const pad = screen.getByTestId('stick-pad')
    expect(pad.style.left).toBe('120px')
    expect(pad.style.top).toBe('260px')
    fireEvent.pointerMove(zone, { clientX: 168, clientY: 260, buttons: 1, pointerId: 1 })
    expect(useGame.getState().stick.x).toBeCloseTo(1)
    expect(useGame.getState().stick.y).toBeCloseTo(0)
    // Dragging well past the edge pulls the pad along, so turning back answers at once.
    fireEvent.pointerMove(zone, { clientX: 268, clientY: 260, buttons: 1, pointerId: 1 })
    expect(parseFloat(pad.style.left)).toBe(220)
    fireEvent.pointerMove(zone, { clientX: 172, clientY: 260, buttons: 1, pointerId: 1 })
    expect(useGame.getState().stick.x).toBeCloseTo(-1)
    fireEvent.pointerUp(zone, { pointerId: 1 })
    expect(useGame.getState().stick).toEqual({ x: 0, y: 0 })
  })

  it('a second finger landing in the corner (say, to turn the camera) leaves the thumb in charge', () => {
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 1 })
    fireEvent.pointerDown(zone, { clientX: 40, clientY: 300, pointerId: 2 })
    expect(screen.getByTestId('stick-pad').style.left).toBe('120px')
    fireEvent.pointerMove(zone, { clientX: 168, clientY: 260, buttons: 1, pointerId: 1 })
    fireEvent.pointerUp(zone, { pointerId: 2 })
    expect(useGame.getState().stick.x).toBeCloseTo(1)
  })

  it('still answers after it was hidden mid-press (building opened under the thumb)', () => {
    render(<Joystick />)
    fireEvent.pointerDown(screen.getByTestId('stick-zone'), { clientX: 120, clientY: 260, pointerId: 1 })
    act(() => useGame.setState((s) => ({ build: { ...s.build, open: true } })))
    expect(screen.queryByTestId('stick-zone')).toBeNull()
    expect(useGame.getState().stick).toEqual({ x: 0, y: 0 })
    act(() => useGame.setState((s) => ({ build: { ...s.build, open: false } })))
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 100, clientY: 200, pointerId: 7 })
    fireEvent.pointerMove(zone, { clientX: 100, clientY: 248, buttons: 1, pointerId: 7 })
    expect(useGame.getState().stick.y).toBeCloseTo(1)
  })

  it('"Tap to move" hides the joystick and lets a tap on the ground walk; "Joystick" stops taps walking', () => {
    expect(tapWalks()).toBe(false)
    useMoveMode.getState().set('tap')
    expect(tapWalks()).toBe(true)
    render(<Joystick />)
    expect(screen.queryByTestId('stick-zone')).toBeNull()
    expect(JSON.parse(localStorage.getItem('eduventure.move')!)).toBe('tap')
  })

  it('with a mouse, a click always walks and there is no joystick', () => {
    touch(false)
    expect(tapWalks()).toBe(true)
    render(<Joystick />)
    expect(screen.queryByTestId('stick-zone')).toBeNull()
  })
})
