class Product {
  #sku; #name; #price;

  constructor(sku, name, price) {
    if (!sku || !name || !Number.isFinite(price) || price < 0)
      throw new Error("Некорректный товар");
    this.#sku = sku;
    this.#name = name;
    this.#price = price;
  }

  get sku() { return this.#sku; }
  get name() { return this.#name; }
  get price() { return this.#price; }
}

module.exports = Product;