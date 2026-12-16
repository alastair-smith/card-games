/** Fails the test if the subscription has ended. */
export const readNextUpdate = async <Update>(
  updates: AsyncIterator<Update>,
): Promise<Update> => {
  const result = await updates.next();
  if (result.done) {
    throw new Error('Expected another update, but the subscription ended');
  }
  return result.value;
};
