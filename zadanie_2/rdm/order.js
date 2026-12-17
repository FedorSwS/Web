const Product = require("./product");

const MAX_ITEMS = 10;
const MIN_QTY = 1;
const MAX_QTY = 5;
const DISCOUNT_THRESHOLD = 10000;
const DISCOUNT_RATE = 0.05;
const round = (n) => Math.round(n * 100) / 100;

class OrderItem {
  #product; #qty;

  constructor(product, qty) {
    if (!(product instanceof Product)) throw new Error("Ожидается Product");
    this.#product = product;
    this.#setQty(qty);
  }

  #setQty(qty) {
    if (!Number.isInteger(qty) || qty < MIN_QTY || qty > MAX_QTY)
      throw new Error(`Количество должно быть от ${MIN_QTY} до ${MAX_QTY}`);
    this.#qty = qty;
  }

  increase(qty) {
    if (!Number.isInteger(qty) || qty <= 0)
      throw new Error("Добавляемое количество должно быть > 0");
    this.#setQty(this.#qty + qty);
  }

  decrease(qty) {
  if (qty !== Infinity && (!Number.isInteger(qty) || qty <= 0))
    throw new Error("Удаляемое количество должно быть > 0");
  const next = this.#qty - qty;
  if (next <= 0) return 0;
  this.#setQty(next);
  return this.#qty;
}

  get sku() { return this.#product.sku; }
  get qty() { return this.#qty; }
  get subtotal() { return round(this.#product.price * this.#qty); }

  toSnapshot() {
    return Object.freeze({
      sku: this.#product.sku,
      name: this.#product.name,
      price: this.#product.price,
      qty: this.#qty,
      subtotal: this.subtotal,
    });
  }
}

class Order {
  #id; #customerId; #items = new Map();

  constructor(id, customerId) {
    if (!id || !customerId) throw new Error("Нужны id заказа и покупателя");
    this.#id = id;
    this.#customerId = customerId;
  }

  addItem(product, qty = 1) {
    if (!(product instanceof Product)) throw new Error("Ожидается Product");
    const item = this.#items.get(product.sku);
    if (item) return item.increase(qty);
    if (this.#items.size >= MAX_ITEMS)
      throw new Error(`Не более ${MAX_ITEMS} позиций в заказе`);
    this.#items.set(product.sku, new OrderItem(product, qty));
  }

  removeItem(sku, qty = Infinity) {
    const item = this.#items.get(sku);
    if (!item) throw new Error(`Товар ${sku} не найден`);
    if (item.decrease(qty) === 0) this.#items.delete(sku);
  }

  get id() { return this.#id; }
  get customerId() { return this.#customerId; }
  get items() { return [...this.#items.values()].map((i) => i.toSnapshot()); }

  get total() {
    return round([...this.#items.values()].reduce((s, i) => s + i.subtotal, 0));
  }

  get discountedTotal() {
    return this.total > DISCOUNT_THRESHOLD
      ? round(this.total * (1 - DISCOUNT_RATE))
      : this.total;
  }
}

module.exports = Order;