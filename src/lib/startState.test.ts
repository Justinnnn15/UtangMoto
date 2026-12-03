// Tests for what the app decides at start-up. Run with: npm test

import { readStartState } from './startState';

const ok = <T,>(value: T) => () => Promise.resolve(value);
const fail = () => Promise.reject(new Error('storage broken'));

test('first launch: no owner, nobody logged in', async () => {
  expect(await readStartState({ getOwnerId: ok(null), readSession: ok(null), clearSession: ok(undefined) }))
    .toEqual({ ownerExists: false, ownerId: null });
});

test('a saved login for the owner logs straight in', async () => {
  expect(await readStartState({ getOwnerId: ok(1), readSession: ok(1), clearSession: ok(undefined) }))
    .toEqual({ ownerExists: true, ownerId: 1 });
});

test('a saved login for someone else is forgotten', async () => {
  const clearSession = jest.fn(ok(undefined));
  expect(await readStartState({ getOwnerId: ok(1), readSession: ok(7), clearSession }))
    .toEqual({ ownerExists: true, ownerId: null });
  expect(clearSession).toHaveBeenCalled();
});

test('BUG FIX: secure storage failing no longer leaves the app stuck loading', async () => {
  expect(await readStartState({ getOwnerId: ok(1), readSession: fail, clearSession: ok(undefined) }))
    .toEqual({ ownerExists: true, ownerId: null }); // goes to Log in
});

test('BUG FIX: the database failing never offers Sign up for a second account', async () => {
  expect(await readStartState({ getOwnerId: fail, readSession: ok(1), clearSession: ok(undefined) }))
    .toEqual({ ownerExists: true, ownerId: null });
});
