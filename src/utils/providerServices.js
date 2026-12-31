/**
 * Normalize the booking provider catalog for scheduling controls.
 *
 * The backend already returns active, product-approved services and uses
 * `service_type_key`/`title`. Accept the older catalog shape only when it
 * explicitly says the service is active and product-approved.
 */
export function normalizeProviderServices(data) {
  const items = Array.isArray(data)
    ? data
    : Array.isArray(data?.services)
      ? data.services
      : Array.isArray(data?.items)
        ? data.items
        : [];

  return items
    .filter((service) => {
      if (!service || typeof service !== "object") return false;
      const canonical = typeof service.service_type_key === "string";
      const key = canonical ? service.service_type_key : service.key;
      if (typeof key !== "string" || !key.trim()) return false;
      if (service.active === false) return false;
      if (service.approval_status && service.approval_status !== "product_approved") {
        return false;
      }
      return canonical || (
        service.active === true && service.approval_status === "product_approved"
      );
    })
    .map((service) => {
      const key = service.service_type_key ?? service.key;
      return {
        ...service,
        key,
        name: service.title ?? service.name ?? key,
      };
    });
}
