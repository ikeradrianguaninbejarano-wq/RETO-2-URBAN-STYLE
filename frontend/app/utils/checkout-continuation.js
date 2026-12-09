import {
  readCart,
  writeCart,
  readCoupon,
  writeCoupon,
  readSession,
  writeSession,
  removeSession,
  isValidCartItems,
} from './storage';
const key = 'urban-checkout-continuation-v1',
  ttl = 30 * 60 * 1000;
export function rememberCheckout() {
  const items = readCart();
  if (!items.length) return false;
  if (
    !writeSession(key, { items, coupon: readCoupon(), createdAt: Date.now() })
  )
    throw Error(
      'Permite guardar la sesión para conservar tu bolsa al iniciar sesión.',
    );
  return true;
}
export function discardCheckout() {
  removeSession(key);
}
export function resumeCheckout() {
  const saved = readSession(key);
  if (!saved) return false;
  if (
    !isValidCartItems(saved.items) ||
    !saved.items.length ||
    !Number.isFinite(saved.createdAt) ||
    Date.now() - saved.createdAt > ttl ||
    saved.createdAt > Date.now()
  ) {
    discardCheckout();
    return false;
  }
  if (!readCart().length) {
    writeCart(saved.items);
    if (
      !readCoupon() &&
      typeof saved.coupon === 'string' &&
      saved.coupon.length <= 30
    )
      writeCoupon(saved.coupon);
  }
  discardCheckout();
  return true;
}
