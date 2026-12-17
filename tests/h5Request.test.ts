import { describe, expect, it, vi } from 'vitest';
import { executeH5Request } from '../src/api/h5Request';

describe('executeH5Request', () => {
  it('uses local data and skips the server in offline mode', async () => {
    const online = vi.fn(async () => 'server');
    const local = vi.fn(async () => 'local');

    const result = await executeH5Request(true, online, local);

    expect(result).toBe('local');
    expect(local).toHaveBeenCalledOnce();
    expect(online).not.toHaveBeenCalled();
  });

  it('uses the server and skips local data in online mode', async () => {
    const online = vi.fn(async () => 'server');
    const local = vi.fn(async () => 'local');

    const result = await executeH5Request(false, online, local);

    expect(result).toBe('server');
    expect(online).toHaveBeenCalledOnce();
    expect(local).not.toHaveBeenCalled();
  });

  it('reports an offline error without falling back to the network', async () => {
    const online = vi.fn(async () => 'server');
    const local = vi.fn(async () => {
      throw new Error('本地数据错误');
    });
    const onError = vi.fn();

    await expect(executeH5Request(true, online, local, onError)).rejects.toThrow(
      '本地数据错误',
    );
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: '本地数据错误' }));
    expect(online).not.toHaveBeenCalled();
  });
});
