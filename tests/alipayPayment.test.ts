import { describe, expect, it, vi } from 'vitest';
import { submitAlipayForm } from '../src/api/alipayPayment';

describe('submitAlipayForm', () => {
  it('writes the server-generated form into the page exactly once', () => {
    const target = {
      open: vi.fn(),
      write: vi.fn(),
      close: vi.fn(),
    };

    submitAlipayForm('<form id="alipay-form"></form>', target);

    expect(target.open).toHaveBeenCalledOnce();
    expect(target.write).toHaveBeenCalledOnce();
    expect(target.write).toHaveBeenCalledWith('<form id="alipay-form"></form>');
    expect(target.close).toHaveBeenCalledOnce();
  });

  it('rejects an empty payment form without changing the page', () => {
    const target = {
      open: vi.fn(),
      write: vi.fn(),
      close: vi.fn(),
    };

    expect(() => submitAlipayForm('   ', target)).toThrow('支付宝支付表单为空');
    expect(target.open).not.toHaveBeenCalled();
    expect(target.write).not.toHaveBeenCalled();
  });
});
