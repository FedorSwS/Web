const assert = require("assert");
const Product = require("./product");
const Order = require("./order");

function test(name, fn) {
  fn();
  console.log("OK:", name);
}

test("Модуль order.js не экспортирует OrderItem наружу", () => {
  const exported = require("./order");
  assert.strictEqual(exported, Order);
  assert.strictEqual(exported.OrderItem, undefined);
});

test("Снимок заморожен и не даёт менять заказ в обход addItem", () => {
  const order = new Order("ORD-8", "CUST-1");
  order.addItem(new Product("SKU-1", "Товар", 100), 2);

  const snapshot = order.items[0];
  assert.strictEqual(Object.isFrozen(snapshot), true);
  snapshot.qty = 99;
  assert.strictEqual(order.items[0].qty, 2);
  assert.strictEqual(order.total, 200);
});

test("Один Product может независимо использоваться в разных заказах", () => {
  const shared = new Product("SKU-1", "Товар", 500);
  const o1 = new Order("ORD-9", "CUST-1");
  const o2 = new Order("ORD-10", "CUST-2");

  o1.addItem(shared, 2);
  o2.addItem(shared, 1);
  o1.removeItem("SKU-1", 1);

  assert.strictEqual(o1.total, 500);
  assert.strictEqual(o2.total, 500);
  assert.strictEqual(o1.items[0].qty, 1);
  assert.strictEqual(o2.items[0].qty, 1);
});


test("Некорректный товар (пустые поля, цена < 0, NaN)", () => {
  assert.throws(() => new Product("", "Товар", 100));
  assert.throws(() => new Product("SKU-1", "", 100));
  assert.throws(() => new Product("SKU-1", "Товар", -1));
  assert.throws(() => new Product("SKU-1", "Товар", NaN));
});

test("Некорректный заказ (пустой id или customerId)", () => {
  assert.throws(() => new Order("", "CUST-1"));
  assert.throws(() => new Order("ORD-1", ""));
});

test("Агрегация одинакового товара по sku", () => {
  const order = new Order("ORD-1", "CUST-1");
  const p = new Product("SKU-1", "Чехол", 1000);
  order.addItem(p, 2);
  order.addItem(p, 3);

  assert.strictEqual(order.items.length, 1);
  assert.strictEqual(order.items[0].qty, 5);
  assert.strictEqual(order.total, 5000);
});

test("Частичное, полное и ошибочное удаление", () => {
  const order = new Order("ORD-2", "CUST-1");
  const p1 = new Product("SKU-1", "Товар 1", 1000);
  const p2 = new Product("SKU-2", "Товар 2", 500);
  order.addItem(p1, 3);
  order.addItem(p2, 2);

  order.removeItem("SKU-1", 1); 
  assert.strictEqual(order.items.find((i) => i.sku === "SKU-1").qty, 2);

  order.removeItem("SKU-1", 2); 
  assert.strictEqual(order.items.length, 1);

  order.removeItem("SKU-2"); 
  assert.strictEqual(order.items.length, 0);

  assert.throws(() => order.removeItem("SKU-999"));
});

test("Скидка 5% только при сумме строго > 10000", () => {
  const exact = new Order("ORD-3", "CUST-1");
  exact.addItem(new Product("SKU-1", "Товар", 10000), 1);
  assert.strictEqual(exact.total, 10000);
  assert.strictEqual(exact.discountedTotal, 10000);

  const over = new Order("ORD-4", "CUST-1");
  over.addItem(new Product("SKU-1", "Товар", 10001), 1);
  assert.strictEqual(over.total, 10001);
  assert.strictEqual(over.discountedTotal, 9500.95);
});

test("Количество в позиции", () => {
  const order = new Order("ORD-5", "CUST-1");
  const p = new Product("SKU-1", "Товар", 100);

  assert.throws(() => order.addItem(p, 0));
  assert.throws(() => order.addItem(p, -1));
  assert.throws(() => order.addItem(p, 1.5));
  assert.throws(() => order.addItem(p, 6));

  order.addItem(p, 3);
  assert.throws(() => order.addItem(p, 3)); 
  assert.strictEqual(order.items[0].qty, 3); 
});

test("Лимит 10 позиций", () => {
  const order = new Order("ORD-6", "CUST-1");
  for (let i = 1; i <= 10; i++) {
    order.addItem(new Product(`SKU-${i}`, `Товар ${i}`, 100), 1);
  }
  assert.strictEqual(order.items.length, 10);
  assert.throws(() => order.addItem(new Product("SKU-11", "Товар 11", 100), 1));
});

test("Защита от внешнего изменения коллекции и неверного типа", () => {
  const order = new Order("ORD-7", "CUST-1");
  const p = new Product("SKU-1", "Товар", 100);
  order.addItem(p, 1);

  order.items.push("мусор");
  assert.strictEqual(order.items.length, 1);

  assert.throws(() => order.addItem({ sku: "X", name: "Fake", price: 10 }, 1));
});