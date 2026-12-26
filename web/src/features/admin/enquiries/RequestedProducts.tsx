import { ExternalLink } from 'lucide-react';
import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Panel } from '@/components/ui/PageHeader';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

type RequestedProduct = AdminEnquiryDetail['products'][number];

function ProductName({ product }: { product: RequestedProduct }) {
  if (product.productId) {
    return (
      <AppLink to={`/admin/products/${product.productId}`} className="ibx-link ibx-product__name">
        {product.name}
      </AppLink>
    );
  }
  if (product.slug) {
    return (
      <a
        className="ibx-link ibx-product__name"
        href={`/shop/${encodeURIComponent(product.slug)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {product.name}
        <ExternalLink size={14} aria-hidden="true" />
        <span className="sr-only"> (opens the public page in a new tab)</span>
      </a>
    );
  }
  return <span className="ibx-product__name">{product.name}</span>;
}

/**
 * What the customer asked about, as it was when they sent it (name, SKU, variant, their quantity
 * note). A product still in the catalogue links to its admin page; one that only exists as a
 * published page links there; a removed one is plain text.
 */
export function RequestedProducts({ products }: { products: AdminEnquiryDetail['products'] }) {
  return (
    <Panel title="Requested products">
      {products.length === 0 ? (
        <p className="ibx-muted">The customer did not pick any products — a general enquiry.</p>
      ) : (
        <ul className="ibx-products-list">
          {products.map((product) => (
            <li key={product.id} className="ibx-product">
              <p className="ibx-product__line">
                <ProductName product={product} />
                <span className="ibx-sku">{product.sku}</span>
              </p>
              {product.variantLabel ? (
                <p className="ibx-product__meta">Variant: {product.variantLabel}</p>
              ) : null}
              {product.quantityNote ? (
                <p className="ibx-product__meta">Quantity: {product.quantityNote}</p>
              ) : null}
              {product.productId && product.slug ? (
                <a
                  className="ibx-link ibx-product__public"
                  href={`/shop/${encodeURIComponent(product.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on the website
                  <ExternalLink size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
              {!product.productId && !product.slug ? (
                <p className="ibx-product__meta ibx-muted">No longer in the catalogue.</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
