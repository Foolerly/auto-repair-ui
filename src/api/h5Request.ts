export async function executeH5Request<T>(
  offline: boolean,
  online: () => Promise<T>,
  local: () => Promise<T>,
  onError: (error: Error) => void = () => {},
): Promise<T> {
  if (!offline) {
    return online();
  }
  try {
    return await local();
  } catch (error) {
    const normalized = error instanceof Error ? error : new Error(String(error));
    onError(normalized);
    throw normalized;
  }
}
