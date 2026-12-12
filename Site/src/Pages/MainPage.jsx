import { useEffect, useMemo, useState } from "react";
import { API_URL } from "../Admin/api";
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

function cartCount() {
	return JSON.parse(localStorage.getItem("rotorlab-cart") || "[]").reduce((sum, item) => sum + item.quantity, 0);
}

function addToCart(product) {
	const cart = JSON.parse(localStorage.getItem("rotorlab-cart") || "[]");
	const existing = cart.find((item) => item._id === product._id);
	const next = existing
		? cart.map((item) => item._id === product._id ? { ...item, quantity: Math.min(item.quantity + 1, 10) } : item)
		: [...cart, { ...product, quantity: 1 }];
	localStorage.setItem("rotorlab-cart", JSON.stringify(next));
	window.dispatchEvent(new Event("rotorlab-cart-change"));
}

export default function Home() {
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [search, setSearch] = useState("");
	const [selectedCategories, setSelectedCategories] = useState([]);
	const [selectedBrands, setSelectedBrands] = useState([]);
	const [inStock, setInStock] = useState(false);
	const [minPrice, setMinPrice] = useState("");
	const [maxPrice, setMaxPrice] = useState("");
	const [sort, setSort] = useState("newest");
	const [page, setPage] = useState(1);
	const [count, setCount] = useState(0);
	const [cartItems, setCartItems] = useState(() => JSON.parse(localStorage.getItem("rotorlab-cart") || "[]"));

	useEffect(() => {
		const syncCartCount = () => setCartItems(JSON.parse(localStorage.getItem("rotorlab-cart") || "[]"));
		window.addEventListener("rotorlab-cart-change", syncCartCount);
		return () => window.removeEventListener("rotorlab-cart-change", syncCartCount);
	}, []);

	useEffect(() => {
		async function load() {
			setLoading(true);
			setLoadError("");
			try {
				const [productResponse, categoryResponse] = await Promise.all([
					fetch(`${API_URL}/api/products`),
					fetch(`${API_URL}/api/categories`),
				]);
				const [productData, categoryData] = await Promise.all([productResponse.json(), categoryResponse.json()]);
				if (!productResponse.ok) throw new Error(productData.message || "Could not load parts.");
				if (!categoryResponse.ok) throw new Error(categoryData.message || "Could not load categories.");
				if (Array.isArray(productData)) setProducts(productData);
				if (Array.isArray(categoryData)) setCategories(categoryData);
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

	useEffect(() => setPage(1), [search, selectedCategories, selectedBrands, inStock, minPrice, maxPrice, sort]);

	const brands = useMemo(() => [...new Set(products.map((product) => product.brand).filter(Boolean))].sort(), [products]);
	const filtered = useMemo(() => {
		const needle = search.trim().toLowerCase();
		const result = products.filter((product) => {
			if (needle && !`${product.title || product.name} ${product.description || ""} ${product.brand || ""}`.toLowerCase().includes(needle)) return false;
			if (selectedCategories.length && !selectedCategories.includes(product.category?.slug)) return false;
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

	useEffect(() => setCount(filtered.length), [filtered]);
	useEffect(() => {
		const categoryId = new URLSearchParams(window.location.hash.split("?")[1] || "").get("category");
		if (!categoryId) return;
		const category = categories.find((entry) => entry._id === categoryId);
		if (category) setSelectedCategories([category.slug]);
	}, [categories]);

	const pageSize = 6;
	const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
	const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
	const kit = KIT_IDS.map((id) => products.find((product) => product._id === id)).filter(Boolean);
	const kitTotal = kit.reduce((sum, product) => sum + Number(product.price), 0);

	function toggleCategory(slug) {
		setSelectedCategories((current) => current.includes(slug) ? current.filter((value) => value !== slug) : [...current, slug]);
	}
	function toggleBrand(brand) {
		setSelectedBrands((current) => current.includes(brand) ? current.filter((value) => value !== brand) : [...current, brand]);
	}
	function countCategory(category) {
		return products.filter((product) => product.category?.slug === category.slug).length;
	}
	function countBrand(brand) {
		return products.filter((product) => product.brand === brand).length;
	}

	return (
		<>
			<div className="announcement"><span>Free delivery in Kutaisi over 150 ₾</span><span>Orders before 15:00 ship the same day</span></div>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<label className="search"><span className="sr-only">Search parts</span><input type="search" placeholder="Search parts: 2207, F7, 6S..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
				<nav className="user-actions" aria-label="Main navigation">
					{(() => {
						const user = JSON.parse(localStorage.getItem("rotorlab-user") || "null");
						return <a href="#/account">{user ? user.name : "Log in"}</a>;
					})()}
					<a className="cart-link" href="#/cart">Cart · {cartItems.reduce((sum, item) => sum + item.quantity, 0)}</a>
				</nav>
			</header>
			<main>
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
						<button type="button" key={category._id} className={selectedCategories.includes(category.slug) ? "active" : ""} onClick={() => toggleCategory(category.slug)}>
							<span>{category.name.slice(0, 3).toUpperCase()}</span><strong>{category.name}</strong><small>{countCategory(category)} parts</small>
						</button>
					))}
				</nav>
				<section className="catalog" id="products">
					<aside className="filters">
						<div className="filter-group"><h3>Category</h3><ul>{categories.map((category) => (
							<li key={category._id}><label><input type="checkbox" checked={selectedCategories.includes(category.slug)} onChange={() => toggleCategory(category.slug)} /><span>{category.name}</span><small>{countCategory(category)}</small></label></li>
						))}</ul></div>
						<div className="filter-group"><h3>Stock</h3><label className="stock-filter"><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /><span>In stock only</span></label></div>
						<div className="filter-group"><h3>Price, ₾</h3><div className="price-filter"><input aria-label="Min price" type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /><input aria-label="Max price" type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></div></div>
						<div className="filter-group"><h3>Brand</h3><ul>{brands.map((brand) => (
							<li key={brand}><label><input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleBrand(brand)} /><span>{brand}</span><small>{countBrand(brand)}</small></label></li>
						))}</ul></div>
					</aside>
					<div className="catalog-main">
						<div className="catalog-heading"><div><h2>All parts</h2><span>{count} parts</span></div><label>Sort<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Title A to Z</option></select></label></div>
						{loading ? <p className="store-message">Loading parts...</p> : (
							<>
								{loadError && <p className="store-message error" role="alert">{loadError}</p>}
								{!loadError && filtered.length === 0 && <p className="store-message">No parts match your filters.</p>}
								<ul className="product-grid">{visible.map((product) => {
									const specs = product.specs || [];
									const lead = specs[0]?.value || product.category?.name || "Drone part";
									return (
										<li className="product-card" key={product._id}>
											<div className="product-art"><span>{lead}</span></div>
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
