import { useEffect, useMemo, useState } from "react";
import { API_URL, getUserToken, queueCartItem, userAuthFetch } from "../Admin/api";
import "./MainPage.css";

const KIT_IDS = [
	"6b0a668b161d0d067a04402c",
	"6b0a668b161d0d067a04401d",
	"6b0a668b161d0d067a044034",
	"6b0a668b161d0d067a044040",
	"6b0a668b161d0d067a044058",
	"6b0a668b161d0d067a044050",
];
const kitLabels = ["Frame", "Motors", "ESC", "Flight controller", "Camera", "Props"];

export default function Home() {
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [search, setSearch] = useState("");
	const [selectedCategories, setSelectedCategories] = useState(() => {
		const categoryId = new URLSearchParams(window.location.hash.split("?")[1] || "").get("category");
		return categoryId ? [categoryId] : [];
	});
	const [selectedBrands, setSelectedBrands] = useState([]);
	const [inStock, setInStock] = useState(false);
	const [minPrice, setMinPrice] = useState("");
	const [maxPrice, setMaxPrice] = useState("");
	const [sort, setSort] = useState("newest");
	const [page, setPage] = useState(1);
	const [cartCount, setCartCount] = useState(0);
	const [cartError, setCartError] = useState("");
	const [checkoutMessage, setCheckoutMessage] = useState("");

	useEffect(() => {
		let active = true;
		async function loadCartCount() {
			if (!getUserToken()) return;
			try {
				const response = await userAuthFetch(`${API_URL}/api/cart`);
				const data = await response.json();
				if (!response.ok) throw new Error(data.message || "Could not load your cart.");
				if (active) setCartCount(data.count || 0);
			} catch (error) {
				if (active) setCartError(error.message || "Could not load your cart.");
			}
		}
		loadCartCount();
		return () => { active = false; };
	}, []);

	useEffect(() => {
		async function load() {
			setLoading(true);
			setLoadError("");
			try {
				const [productResponse, categoryResponse] = await Promise.all([
					fetch(`${API_URL}/api/shop/products`),
					fetch(`${API_URL}/api/shop/facets`),
				]);
				const [productData, categoryData] = await Promise.all([productResponse.json(), categoryResponse.json()]);
				if (!productResponse.ok) throw new Error(productData.message || "Could not load parts.");
				if (!categoryResponse.ok) throw new Error(categoryData.message || "Could not load categories.");
				if (Array.isArray(productData)) setProducts(productData);
				if (Array.isArray(categoryData.categories)) setCategories(categoryData.categories);
			} catch (error) {
				setProducts([]);
				setCategories([]);
				setLoadError(error.message || "Could not connect to the parts server.");
			} finally {
				setLoading(false);
			}
		}
		load();
	}, []);

	const brands = useMemo(() => [...new Set(products.map((product) => product.brand).filter(Boolean))].sort(), [products]);
	const filtered = useMemo(() => {
		const needle = search.trim().toLowerCase();
		const result = products.filter((product) => {
			if (needle && !`${product.title || product.name} ${product.description || ""} ${product.brand || ""}`.toLowerCase().includes(needle)) return false;
			if (selectedCategories.length && !selectedCategories.includes(product.category?._id)) return false;
			if (selectedBrands.length && !selectedBrands.includes(product.brand)) return false;
			if (inStock && product.stock <= 0) return false;
			if (minPrice !== "" && Number(product.price) < Number(minPrice)) return false;
			if (maxPrice !== "" && Number(product.price) > Number(maxPrice)) return false;
			return true;
		});
		if (sort === "price-low") result.sort((a, b) => a.price - b.price);
		if (sort === "price-high") result.sort((a, b) => b.price - a.price);
		if (sort === "name") result.sort((a, b) => (a.title || a.name).localeCompare(b.title || b.name));
		return result;
	}, [products, search, selectedCategories, selectedBrands, inStock, minPrice, maxPrice, sort]);

	const pageSize = 6;
	const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
	const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
	const kit = KIT_IDS.map((id) => products.find((product) => product._id === id)).filter(Boolean);
	const kitTotal = kit.reduce((sum, product) => sum + Number(product.price), 0);

	function toggleCategory(categoryId) {
		setPage(1);
		setSelectedCategories((current) => current.includes(categoryId) ? current.filter((value) => value !== categoryId) : [...current, categoryId]);
	}
	function toggleBrand(brand) {
		setPage(1);
		setSelectedBrands((current) => current.includes(brand) ? current.filter((value) => value !== brand) : [...current, brand]);
	}
	function countCategory(category) {
		return category.count ?? products.filter((product) => product.category?.slug === category.slug).length;
	}
	function countBrand(brand) {
		return products.filter((product) => product.brand === brand).length;
	}

	async function addToCart(product) {
		if (!getUserToken()) {
			queueCartItem(product._id);
			window.location.assign("#/account");
			return;
		}
		setCartError("");
		try {
			const response = await userAuthFetch(`${API_URL}/api/cart/items`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ productId: product._id, quantity: 1 }),
			});
			const data = await response.json();
			if (!response.ok) throw new Error(data.message || "Could not add this part to your cart.");
			setCartCount(data.count || 0);
		} catch (error) {
			setCartError(error.message || "Could not add this part to your cart.");
		}
	}

	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const result = params.get("checkout");
		if (!result) return;
		let active = true;
		async function resolveCheckout() {
			if (result === "cancelled") {
				setCheckoutMessage("Checkout was cancelled. Your cart is still available.");
			} else if (result === "success") {
				const sessionId = params.get("session_id");
				if (!sessionId || !getUserToken()) {
					setCheckoutMessage("Sign in to confirm your payment.");
				} else {
					try {
						const response = await userAuthFetch(`${API_URL}/api/checkout/session/${encodeURIComponent(sessionId)}`);
						const data = await response.json();
						if (!response.ok) throw new Error(data.message || "Could not confirm your payment.");
						if (active) setCheckoutMessage(data.paid ? "Payment successful. Thank you for your order!" : "Payment has not been completed.");
					} catch (error) {
						if (active) setCheckoutMessage(error.message || "Could not confirm your payment.");
					}
				}
			}
			if (active) window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);
		}
		resolveCheckout();
		return () => { active = false; };
	}, []);

	return (
		<>
			<div className="announcement"><span>Free delivery in Kutaisi over 150 ₾</span><span>Orders before 15:00 ship the same day</span></div>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<label className="search"><span className="sr-only">Search parts</span><input type="search" placeholder="Search parts: 2207, F7, 6S..." value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} /></label>
				<nav className="user-actions" aria-label="Main navigation">
					{(() => {
						const user = JSON.parse(localStorage.getItem("rotorlab-user") || "null");
						return <a href="#/account">{user ? user.name : "Log in"}</a>;
					})()}
					<a className="cart-link" href="#/cart">Cart · {cartCount}</a>
				</nav>
			</header>
			<main>
				{checkoutMessage && <p className="store-message" role="status">{checkoutMessage}</p>}
				{cartError && <p className="store-message error" role="alert">{cartError}</p>}
				<section className="hero">
					<div className="hero-copy">
						<p>FPV and racing drone parts</p>
						<h1>Parts for drones that go fast</h1>
						<div className="hero-buttons"><a className="hero-shop" href="#products">Shop parts</a><button type="button" className="hero-kit" onClick={() => document.querySelector("#products")?.scrollIntoView()}>Build a kit</button></div>
					</div>
					{kit.length > 0 && (
						<aside className="kit-card">
							<h2>Build a 5-inch freestyle drone</h2>
							<p>The 6 parts you need, checked to fit together</p>
							<ul>{kit.map((product, index) => (
								<li key={product._id}><span className="kit-check">✓</span><strong>{kitLabels[index]}</strong><a href={`#/part/${product._id}`}>{product.title || product.name}, {Number(product.price).toFixed(2)} ₾</a></li>
							))}</ul>
							<div className="kit-total"><strong>Full kit</strong><strong>{kitTotal.toFixed(2)} ₾</strong></div>
						</aside>
				 )}
				</section>
				<nav className="category-strip" aria-label="Part categories">
					{categories.map((category) => (
						<button type="button" key={category._id} className={selectedCategories.includes(category._id) ? "active" : ""} onClick={() => toggleCategory(category._id)}>
							<span>{category.name.slice(0, 3).toUpperCase()}</span><strong>{category.name}</strong><small>{countCategory(category)} parts</small>
						</button>
					))}
				</nav>
				<section className="catalog" id="products">
					<aside className="filters">
						<div className="filter-group"><h3>Category</h3><ul>{categories.map((category) => (
							<li key={category._id}><label><input type="checkbox" checked={selectedCategories.includes(category._id)} onChange={() => toggleCategory(category._id)} /><span>{category.name}</span><small>{countCategory(category)}</small></label></li>
						))}</ul></div>
						<div className="filter-group"><h3>Stock</h3><label className="stock-filter"><input type="checkbox" checked={inStock} onChange={(event) => { setPage(1); setInStock(event.target.checked); }} /><span>In stock only</span></label></div>
						<div className="filter-group"><h3>Price, ₾</h3><div className="price-filter"><input aria-label="Min price" type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => { setPage(1); setMinPrice(event.target.value); }} /><input aria-label="Max price" type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => { setPage(1); setMaxPrice(event.target.value); }} /></div></div>
						<div className="filter-group"><h3>Brand</h3><ul>{brands.map((brand) => (
							<li key={brand}><label><input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleBrand(brand)} /><span>{brand}</span><small>{countBrand(brand)}</small></label></li>
						))}</ul></div>
					</aside>
					<div className="catalog-main">
						<div className="catalog-heading"><div><h2>All parts</h2><span>{filtered.length} parts</span></div><label>Sort<select value={sort} onChange={(event) => { setPage(1); setSort(event.target.value); }}><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Title A to Z</option></select></label></div>
						{loading ? <p className="store-message">Loading parts...</p> : (
							<>
								{loadError && <p className="store-message error" role="alert">{loadError}</p>}
								{!loadError && filtered.length === 0 && <p className="store-message">No parts match your filters.</p>}
								<ul className="product-grid">{visible.map((product) => {
									const specs = product.specs || [];
									const lead = specs[0]?.value || product.category?.name || "Drone part";
									return (
										<li className="product-card" key={product._id}>
											<div className="product-art">{product.images?.[0]?.url ? <img src={product.images[0].url} alt={product.title || product.name} /> : <span>{lead}</span>}</div>
											<div className="product-info"><a href={`#/part/${product._id}`}><strong>{product.title || product.name}</strong></a><span>{product.brand}</span></div>
											<dl className="product-specs">{specs.slice(0, 3).map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>
											<div className="product-bottom"><span className={product.stock > 0 ? "in-stock" : "out-stock"}>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span><strong>{Number(product.price).toFixed(2)} ₾</strong><button type="button" disabled={product.stock <= 0} onClick={() => addToCart(product)}>Add</button></div>
										</li>
									);
								})}</ul>
								<div className="pagination"><span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span><div><button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>‹ Previous</button><button type="button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>Next ›</button></div></div>
							</>
						)}
					</div>
				</section>
			</main>
			<footer className="site-footer"><p>RotorLab ships drone parts across Georgia. Prices in Georgian lari.</p><p>Shipping · Returns · <a href="#/admin">Admin</a></p></footer>
		</>
	);
}
