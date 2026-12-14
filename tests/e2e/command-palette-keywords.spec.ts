import { test, expect } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'NExT Command Palette Keywords', () => {
	test( 'plugin is active', async ( { admin, page } ) => {
		await admin.visitAdminPage( 'plugins.php' );
		await expect(
			page.locator(
				'tr[data-plugin="command-palette-keywords/command-palette-keywords.php"]'
			)
		).toHaveClass( /(^|\s)active(\s|$)/ );
	} );

	test( 'keyword mappings are passed to the admin screen', async ( {
		admin,
		page,
	} ) => {
		await admin.visitAdminPage( 'index.php' );
		const mappings = await page.evaluate(
			() => ( window as any ).commandPaletteKeywords?.mappings
		);
		expect( mappings[ 'plugins.php' ] ).toContain( 'extensions' );
	} );

	test( 'searching by an added keyword finds the command', async ( {
		admin,
		page,
		pageUtils,
	} ) => {
		await admin.visitAdminPage( 'index.php' );
		// Let the keyword enhancement (debounced) run.
		await page.waitForTimeout( 1000 );

		await pageUtils.pressKeys( 'primary+k' );
		const input = page.getByRole( 'combobox' );
		await expect( input ).toBeVisible();
		await input.fill( 'extensions' );

		await expect(
			page.getByRole( 'option', { name: /Plugins/ } ).first()
		).toBeVisible();
	} );
} );
