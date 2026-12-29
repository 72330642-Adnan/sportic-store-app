// Check required text fields
export function validText(value, maxLength) {
    return typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= maxLength;
}

// Validate product ID
export function validId(id) {
    return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

// Validate product data
export function validProduct(product) {
    const { name, category, price, sizes, image, description } = product;

    const categories = [
        "shoes", "t-shirts", "jackets",
        "shorts", "pants", "accessories"
    ];

    return validText(name, 150) &&
        categories.includes(category) &&
        Number.isFinite(price) &&
        price > 0 &&
        price <= 99999999.99 &&
        Number(price.toFixed(2)) === price &&
        Array.isArray(sizes) &&
        sizes.length > 0 &&
        sizes.every(size =>
            validText(size, 30) ||
            (Number.isFinite(size) && size > 0)
        ) &&
        validText(image, 255) &&
        validText(description, 5000);
}
// Validate order items
export function validOrderItems(items) {
    if (!Array.isArray(items) ||
        items.length === 0 ||
        items.length > 100) {
        return false;
    }

    return items.every((item) => {
        if (!item || typeof item !== "object") {
            return false;
        }

        const { product_id, quantity, selected_size } = item;

        const validSize =
            validText(selected_size, 30) ||
            (typeof selected_size === "number" &&
                Number.isFinite(selected_size) &&
                selected_size > 0 &&
                String(selected_size).length <= 30);

        return (
            validId(product_id) &&
            Number.isInteger(quantity) &&
            quantity > 0 &&
            quantity <= 100 &&
            validSize
        );
    });
}