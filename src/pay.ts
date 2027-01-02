import { Platform } from 'react-native';

import { TEST_MODE, type Plan } from './logic';

export type PayResult = 'ok' | 'cancelled' | 'failed' | 'offline';

/** Кто принимает деньги. Внутри приложений Apple и Google требуют свою оплату, на сайте работает банк. */
export const PAY_WITH = Platform.OS === 'ios' ? 'Оплата через App Store' : Platform.OS === 'android' ? 'Оплата через Google Play' : 'Оплата картой на сайте';

export const PAY_ERROR: Record<Exclude<PayResult, 'ok' | 'cancelled'>, string> = {
  failed: 'Оплата не прошла, деньги не списаны. Попробуйте ещё раз или выберите другую карту.',
  offline: 'Нет интернета. Подключитесь и попробуйте снова, деньги не списаны.',
};

/**
 * Единственное место, где приложение берёт деньги. Серии открываются только после ответа 'ok'.
 * Настоящая оплата: сервер создаёт заказ (create_order), банк или магазин подтверждает его серверу (confirm_order).
 */
export async function pay(plan: Plan['id']): Promise<PayResult> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  await new Promise((done) => setTimeout(done, 500));
  // Пока оплата не подключена, настоящий режим ничего не открывает и не списывает.
  return TEST_MODE && plan ? 'ok' : 'failed';
}
