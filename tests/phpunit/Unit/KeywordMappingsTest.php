<?php
/**
 * Unit tests for keyword mappings and script enqueueing.
 *
 * @package CommandPaletteKeywords
 */

namespace CommandPaletteKeywords\Tests\Unit;

use Brain\Monkey\Filters;
use Brain\Monkey\Functions;
use Yoast\WPTestUtils\BrainMonkey\TestCase;

class KeywordMappingsTest extends TestCase {

	protected function set_up() {
		parent::set_up();
		require_once dirname( __DIR__, 3 ) . '/command-palette-keywords.php';
	}

	public function test_mappings_are_non_empty_string_lists(): void {
		$mappings = cpk_get_keyword_mappings();

		$this->assertNotEmpty( $mappings );
		foreach ( $mappings as $slug => $keywords ) {
			$this->assertMatchesRegularExpression( '/^[a-z0-9-]+\.php(\?.+)?$/', $slug );
			$this->assertNotEmpty( $keywords, "No keywords for {$slug}" );
			$this->assertContainsOnly( 'string', $keywords );
		}
	}

	public function test_mappings_include_core_screens_in_english_and_japanese(): void {
		$mappings = cpk_get_keyword_mappings();

		$this->assertContains( 'plugins', $mappings['plugins.php'] );
		$this->assertContains( 'プラグイン', $mappings['plugins.php'] );
		$this->assertContains( 'カテゴリー', $mappings['edit-tags.php?taxonomy=category'] );
		$this->assertArrayHasKey( 'options-connectors.php', $mappings );
	}

	public function test_mappings_can_be_extended_with_filter(): void {
		Filters\expectApplied( 'cpk_keyword_mappings' )
			->once()
			->andReturnUsing(
				function ( $mappings ) {
					$mappings['my-plugin'] = array( 'custom' );
					return $mappings;
				}
			);

		$mappings = cpk_get_keyword_mappings();

		$this->assertSame( array( 'custom' ), $mappings['my-plugin'] );
		$this->assertArrayHasKey( 'plugins.php', $mappings );
	}

	public function test_enqueue_does_nothing_outside_admin(): void {
		Functions\when( 'is_admin' )->justReturn( false );
		Functions\expect( 'wp_enqueue_script' )->never();
		Functions\expect( 'wp_localize_script' )->never();

		cpk_enqueue_command_keywords();
	}

	public function test_enqueue_registers_script_and_mappings_in_admin(): void {
		Functions\when( 'is_admin' )->justReturn( true );
		Functions\when( 'plugins_url' )->justReturn( 'http://example.com/assets/command-keywords.js' );
		Functions\expect( 'wp_enqueue_script' )
			->once()
			->with( 'command-palette-keywords', \Mockery::type( 'string' ), \Mockery::on( fn( $deps ) => in_array( 'wp-commands', $deps, true ) ), \Mockery::any(), true );
		Functions\expect( 'wp_localize_script' )
			->once()
			->with( 'command-palette-keywords', 'commandPaletteKeywords', array( 'mappings' => cpk_get_keyword_mappings() ) );

		cpk_enqueue_command_keywords();
	}
}
