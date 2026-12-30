import { expect, it } from 'vitest';
import { USUAL } from '../../src/core/keys';
import { cameraKeys, receipt } from '../../src/photos/street';

it('follows remapped actions, including lowering the camera and finding the film', () => {
  const keyboard = cameraKeys('desktop',{ ...USUAL, photo:'KeyL', interact:'KeyY', pause:'Backspace' });
  expect(keyboard.help).toContain('L');
  expect(keyboard.hints).toContain('Y');
  expect(keyboard.hints).toContain('Delete');
  expect(cameraKeys('gamepad',USUAL).hints).toContain('RT');
  expect(cameraKeys('touch',USUAL).help).toContain('tap');
});

it('separates a failed exposure from a full or unsaved one', () => {
  expect(receipt('kept',3)).toContain('03 / 12');
  expect(receipt('session',4)).toContain('tab');
  expect(receipt('failed',5)).toContain('failed');
  expect(receipt('full',12)).toContain('full');
});

it('gives a captured pair its darkroom address without displacing save warnings', () => {
  expect(receipt('kept',3,'swallows')).toContain('West Market');
  expect(receipt('full',12,'swallows')).toContain('full');
  expect(receipt('session',4,'swallows')).toContain('tab');
});
