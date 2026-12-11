const productResponse = await fetch('https://ziakshop.com/products.json?limit=250', { signal: AbortSignal.timeout(20000) });
if (!productResponse.ok) throw new Error('Store products: HTTP ' + productResponse.status);
const { products } = await productResponse.json();
console.log(JSON.stringify(products.map(product => ({ handle: product.handle, title: product.title, id: product.id }))));
for (const brand of ['amazon', 'flipkart', 'instagram', 'whatsapp']) {
  const source = 'https://raw.githubusercontent.com/simple-icons/simple-icons/11.15.0/icons/' + brand + '.svg';
  const response = await fetch(source, { signal: AbortSignal.timeout(20000) });
  console.log(JSON.stringify({ brand, source, status: response.status, svg: response.ok ? await response.text() : '' }));
}
