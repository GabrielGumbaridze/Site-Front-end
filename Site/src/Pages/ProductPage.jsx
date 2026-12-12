import { useEffect, useState } from "react";
import { API_URL } from "../Admin/api";
import "./MainPage.css";

function cartCount() {
	return JSON.parse(localStorage.getItem("rotorlab-cart") || "[]").reduce((sum, item) => sum + item.quantity, 0);
}
function addToCart(product, quantity = 1) {
	const cart = JSON.parse(localStorage.getItem("rotorlab-cart") || "[]");
	const existing = cart.find((item) => item._id === product._id);
	const next = existing
		? cart.map((item) => item._id === product._id ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock || 10) } : item)
		: [...cart, { ...product, quantity }];
	localStorage.setItem("rotorlab-cart", JSON.stringify(next));
	window.dispatchEvent(new Event("rotorlab-cart-change"));
}

export default function ProductPage({ productId }) {
	const [product, setProduct] = useState(null);
	const [related, setRelated] = useState([]);
	const [quantity, setQuantity] = useState(1);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [cartItems, setCartItems] = useState(() => JSON.parse(localStorage.getItem("rotorlab-cart") || "[]"));

	useEffect(() => {
		const syncCartCount = () => setCartItems(JSON.parse(localStorage.getItem("rotorlab-cart") || "[]"));
		window.addEventListener("rotorlab-cart-change", syncCartCount);
		return () => window.removeEventListener("rotorlab-cart-change", syncCartCount);
	}, []);

	useEffect(() => {
		let active = true;
		async function load() {
			setLoading(true);
			setError("");
			setQuantity(1);
			try {
				const [productResponse, productsResponse] = await Promise.all([
					fetch(`${API_URL}/api/products/${productId}`),
					fetch(`${API_URL}/api/products`),
				]);
				const productData = await productResponse.json();
				const productsData = await productsResponse.json();
				if (!productResponse.ok) throw new Error(productData.message || "Part not found.");
				if (active) {
					setProduct(productData);
					setRelated(Array.isArray(productsData) ? productsData.filter((item) => item._id !== productId).slice(0, 2) : []);
				}
			} catch (requestError) {
				if (active) setError(requestError.message || "Could not load this part.");
			} finally {
				if (active) setLoading(false);
			}
		}
		load();
		return () => { active = false; };
	}, [productId]);

	if (loading) return <><Header /><main className="product-detail"><p className="store-message">Loading the part...</p></main></>;
	if (error) return <><Header /><main className="product-detail"><p className="store-message">{error}</p></main></>;

	const title = product.title || product.name;
	const lead = product.specs?.[0]?.value || product.category?.name || "Drone part";

	return (
		<>
			<Header />
			<main className="product-detail">
				<nav className="product-breadcrumb" aria-label="Breadcrumb"><a href="#/">Parts</a><span>/</span><a href={`#/?category=${product.category?._id}`}>{product.category?.name}</a><span>/</span><strong>{title}</strong></nav>
				<article className="product-detail-card">
					<div className="product-visual"><span>{lead}</span></div>
					<div className="product-detail-copy">
						<p className="brand-line">{product.brand} · {product.category?.name}</p>
						<h1>{title}</h1>
						<div className="detail-price-stock"><strong>{Number(product.price).toFixed(2)} ₾</strong><span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span></div>
						<p className="product-detail-description">{product.description}</p>
						<div className="detail-cart-row">
							<div className="quantity-control"><button type="button" disabled={quantity <= 1} onClick={() => setQuantity((value) => value - 1)}>−</button><span>{quantity}</span><button type="button" disabled={quantity >= product.stock} onClick={() => setQuantity((value) => value + 1)}>+</button></div>
							<button className="button button-primary" type="button" disabled={product.stock <= 0} onClick={() => addToCart(product, quantity)}>Add to cart</button>
						</div>
					</div>
				</article>
				<div className="detail-bottom">
					<section className="spec-sheet"><h2>Spec sheet</h2><dl>{product.specs?.map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl></section>
					{related.length > 0 && <section className="spec-sheet"><h2>Often bought together</h2><ul className="product-grid">{related.map((item) => (
						<li className="product-card" key={item._id}>
							<div className="product-art"><span>{item.specs?.[0]?.value || item.category?.name}</span></div>
							<div className="product-info"><a href={`#/part/${item._id}`}><strong>{item.title || item.name}</strong></a><span>{item.brand}</span></div>
							<dl className="product-specs">{item.specs?.slice(0, 3).map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>
							<div className="product-bottom"><span className={item.stock > 0 ? "in-stock" : "out-stock"}>{item.stock > 0 ? `${item.stock} in stock` : "Out of stock"}</span><strong>{Number(item.price).toFixed(2)} ₾</strong><button type="button" disabled={item.stock <= 0} onClick={() => addToCart(item)}>Add</button></div>
						</li>
					))}</ul></section>}
				</div>
			</main>
			<footer className="site-footer"><p>RotorLab ships drone parts across Georgia. Prices in Georgian lari.</p><p>Shipping · Returns · <a href="#/admin">Admin</a></p></footer>
		</>
	);
}

function Header() {
	const cartItems = JSON.parse(localStorage.getItem("rotorlab-cart") || "[]");
	let user = null;
	try { user = JSON.parse(localStorage.getItem("rotorlab-user") || "null"); } catch {}
	return (
		<>
			<div className="announcement"><span>Free delivery in Kutaisi over 150 ₾</span><span>Orders before 15:00 ship the same day</span></div>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<label className="search"><span className="sr-only">Search parts</span><input type="search" placeholder="Search parts: 2207, F7, 6S..." /></label>
				<nav className="user-actions" aria-label="Main navigation"><a href="#/account">{user ? user.name : "Log in"}</a><a className="cart-link" href="#/cart">Cart · {cartItems.reduce((sum, item) => sum + item.quantity, 0)}</a></nav>
			</header>
		</>
	);
}
