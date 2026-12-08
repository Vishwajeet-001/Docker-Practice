import { useEffect, useMemo, useState } from "react";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    fetch("/api/products")
      .then(async (response) => {
        if (!response.ok) throw new Error("We couldn't load the collection. Please try again.");
        return response.json();
      })
      .then(setProducts)
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const cartItems = useMemo(
    () => products.filter((product) => cart[product._id]).map((product) => ({ ...product, quantity: cart[product._id] })),
    [products, cart]
  );
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function addToCart(product) {
    setCart((current) => ({ ...current, [product._id]: Math.min((current[product._id] || 0) + 1, 99) }));
    setNotice(`${product.name} added to your bag.`);
    setError("");
  }

  function changeQuantity(productId, amount) {
    setCart((current) => {
      const quantity = (current[productId] || 0) + amount;
      const updated = { ...current };
      if (quantity <= 0) delete updated[productId];
      else updated[productId] = Math.min(quantity, 99);
      return updated;
    });
  }

  async function placeOrder() {
    setOrdering(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cartItems.map((item) => ({ productId: item._id, quantity: item.quantity })) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your order couldn't be placed.");
      setCart({});
      setNotice(`Order placed. Your order number is ${result.orderId.slice(-8)}.`);
    } catch (orderError) {
      setError(orderError.message);
    } finally {
      setOrdering(false);
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Good Goods home"><span className="brand-mark">g.</span> good goods</a>
        <nav aria-label="Main navigation"><a href="#collection">Shop</a><a href="#story">Our story</a></nav>
        <a className="bag-link" href="#bag">Your bag <span>{itemCount}</span></a>
      </header>

      <main>
        <section className="hero" id="story">
          <div className="hero-copy">
            <p className="eyebrow">A LITTLE MORE THOUGHTFUL</p>
            <h1>Good things,<br /><em>well chosen.</em></h1>
            <p className="hero-text">Everyday essentials with a little extra something. Made to be used, loved, and kept.</p>
            <a className="dark-button" href="#collection">Explore the collection <span>↘</span></a>
          </div>
          <div className="hero-art" aria-label="Illustration of a sunny still life" role="img">
            <div className="sun" /><div className="vase"><span>✿</span></div><div className="book book-one" /><div className="book book-two" />
            <div className="art-caption">THE SLOW<br />LIVING EDITION</div>
          </div>
          <div className="hero-note">Objects for the everyday<br />&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;and the in-between.</div>
        </section>

        <section className="collection" id="collection">
          <div className="section-heading">
            <div><p className="eyebrow">THE GOOD STUFF</p><h2>Find your new favorite.</h2></div>
            <span className="result-count">A small collection, picked with care</span>
          </div>
          {loading && <p className="status">Finding the good stuff…</p>}
          {error && <p className="status error" role="alert">{error}</p>}
          {!loading && !error && (
            <div className="product-grid">
              {products.map((product, index) => (
                <article className={`product-card card-${index % 4}`} key={product._id}>
                  <div className="product-art"><span>{product.icon}</span><small>{product.category}</small></div>
                  <div className="product-info">
                    <div><h3>{product.name}</h3><p>{product.description}</p></div>
                    <div className="product-buy"><strong>{money.format(product.price)}</strong><button onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}>+</button></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="bag-section" id="bag">
          <div className="section-heading"><div><p className="eyebrow">READY WHEN YOU ARE</p><h2>Your bag<span className="bag-count"> ({itemCount})</span></h2></div></div>
          {cartItems.length === 0 ? <p className="empty-bag">Your bag is taking a quiet moment. Add something lovely from the collection.</p> : (
            <div className="bag-content">
              <div className="bag-items">
                {cartItems.map((item) => (
                  <div className="bag-item" key={item._id}>
                    <span className="bag-icon">{item.icon}</span><div className="bag-name"><strong>{item.name}</strong><span>{money.format(item.price)}</span></div>
                    <div className="quantity"><button onClick={() => changeQuantity(item._id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item._id, 1)} aria-label={`Add one ${item.name}`}>+</button></div>
                    <strong className="line-total">{money.format(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
              <div className="order-summary"><p><span>Subtotal</span><strong>{money.format(total)}</strong></p><button className="dark-button" disabled={ordering} onClick={placeOrder}>{ordering ? "Placing order…" : "Place your order"} <span>↗</span></button></div>
            </div>
          )}
        </section>
        {(notice || error) && <div className={`toast ${error ? "toast-error" : ""}`} role={error ? "alert" : "status"}>{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss message">×</button></div>}
      </main>
      <footer><a className="brand" href="#"><span className="brand-mark">g.</span> good goods</a><span>Thoughtful finds for everyday living.</span><span>Made for the little moments. © 2026</span></footer>
    </div>
  );
}
