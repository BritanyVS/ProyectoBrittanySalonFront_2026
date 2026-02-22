import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Módulo de Productos', () => {

  test('1. La página de productos carga y muestra el título correcto', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const heading = page.locator('h1');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText('Productos');
  });

  test('2. El botón "Nuevo Producto" está visible en la página', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const newProductBtn = page.locator('a[href="/products/create"]');
    await expect(newProductBtn).toBeVisible();
    await expect(newProductBtn).toContainText('Nuevo Producto');
  });

  test('3. El campo de búsqueda está presente y acepta texto', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const searchInput = page.locator('input[type="text"], input[placeholder*="uscar"]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('shampoo');
    await expect(searchInput).toHaveValue('shampoo');
  });

  test('4. El botón "Desactivados" está visible y redirige a la ruta correcta', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const deactivatedBtn = page.locator('a[href="/products/deactivated"]');
    await expect(deactivatedBtn).toBeVisible();
    await deactivatedBtn.click();
    await expect(page).toHaveURL(`${BASE_URL}/products/deactivated`);
  });

  test('5. El botón "Nuevo Producto" redirige a la página de creación', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const newProductBtn = page.locator('a[href="/products/create"]');
    await newProductBtn.click();
    await expect(page).toHaveURL(`${BASE_URL}/products/create`);
  });

  test('6. La página de creación de producto muestra el formulario con el campo nombre', async ({ page }) => {
    await page.goto(`${BASE_URL}/products/create`);
    const nameInput = page.locator('input[name="productName"], input[id="productName"], input[placeholder*="nombre"], input[placeholder*="Nombre"]').first();
    await expect(nameInput).toBeVisible();
  });

  test('7. El botón "Categorías" está presente en la página de productos', async ({ page }) => {
    await page.goto(`${BASE_URL}/products`);
    const categoriesBtn = page.locator('a[href="/categories"]');
    await expect(categoriesBtn).toBeVisible();
    await expect(categoriesBtn).toContainText('Categorías');
  });

});
