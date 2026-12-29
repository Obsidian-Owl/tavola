/**
 * The reply of a Scene frame request within the chart time limit of pins §10, or `undefined` when
 * the limit passes first (feature 033 FR-012). The timer stops when the reply comes.
 */
export async function findReplyWithin(reply: Promise<unknown>, limit: number): Promise<unknown> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), limit);
  });
  try {
    return await Promise.race([reply, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
