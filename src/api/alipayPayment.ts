interface FormDocument {
  open(): void;
  write(markup: string): void;
  close(): void;
}

export function submitAlipayForm(form: string, target?: FormDocument) {
  const markup = form?.trim();
  if (!markup) {
    throw new Error('支付宝支付表单为空，请稍后重试');
  }
  if (!/<form[\s>]/i.test(markup)) {
    throw new Error('支付宝支付表单无效，请稍后重试');
  }

  const targetDocument = target
    ?? (typeof document === 'undefined' ? null : document);
  if (!targetDocument) {
    throw new Error('当前环境无法打开支付宝支付页面');
  }

  targetDocument.open();
  targetDocument.write(markup);
  targetDocument.close();
}
